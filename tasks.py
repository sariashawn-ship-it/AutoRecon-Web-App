import os
from celery import Celery
from app import app, db
from models import ReconJob, ReconResult
from recon_engine import AutoReconEngine
from datetime import datetime

def make_celery(app):
    celery = Celery(
        app.import_name,
        backend=app.config['RESULT_BACKEND'],
        broker=app.config['CELERY_BROKER_URL']
    )
    celery.conf.update(app.config)
    return celery

celery = make_celery(app)

@celery.task(bind=True)
def run_recon_task(self, job_id, target_domain):
    with app.app_context():
        job = ReconJob.query.get(job_id)
        if not job:
            return
        
        job.status = 'running'
        job.started_at = datetime.utcnow()
        db.session.commit()
        
        try:
            engine = AutoReconEngine(job_id, target_domain, app.config['OUTPUT_FOLDER'])
            
            def update_progress(p):
                self.update_state(state='PROGRESS', meta={'progress': p})
                job.progress = p
                db.session.commit()
            
            results = engine.run_all(update_progress)
            
            job.subdomains_count = len(results['subdomains'])
            job.urls_count = len(results['urls'])
            job.open_ports_count = len(results['open_ports'])
            job.result_file_path = os.path.join(f'job_{job_id}', 'results.json')
            
            # Store results
            for sub in results['subdomains'][:50]:
                res = ReconResult(job_id=job.id, data_type='subdomain', data_value=sub)
                db.session.add(res)
            
            for port in results['open_ports']:
                res = ReconResult(job_id=job.id, data_type='port', data_value=port)
                db.session.add(res)
                
            job.status = 'completed'
            job.completed_at = datetime.utcnow()
            db.session.commit()
            
            return {'status': 'completed', 'results': len(results['subdomains'])}
            
        except Exception as e:
            job.status = 'failed'
            db.session.commit()
            return {'status': 'failed', 'error': str(e)}
