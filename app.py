import os
from flask import Flask, render_template, request, redirect, url_for, flash, send_from_directory, jsonify
from flask_login import LoginManager, login_required, current_user
from flask_migrate import Migrate
from models import db, User, ReconJob, ReconResult
from auth import auth_bp
from config import Config
from recon_engine import AutoReconEngine
from translations import TRANSLATIONS
import threading
from datetime import datetime
from flask import session

app = Flask(__name__)
app.config.from_object(Config)

# Ensure output directory exists
if not os.path.exists(app.config['OUTPUT_FOLDER']):
    os.makedirs(app.config['OUTPUT_FOLDER'])

# Initialize Database
db.init_app(app)
migrate = Migrate(app, db)

# Initialize Login Manager
login_manager = LoginManager()
login_manager.login_view = 'auth.login'
login_manager.init_app(app)

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

app.register_blueprint(auth_bp, url_prefix='/auth')

@app.context_processor
def utility_processor():
    def get_text(key):
        lang = session.get('lang', 'en')
        return TRANSLATIONS.get(lang, TRANSLATIONS['en']).get(key, key)
    return dict(t=get_text, current_lang=session.get('lang', 'en'))

@app.route('/set_lang/<lang>')
def set_lang(lang):
    if lang in ['en', 'ku']:
        session['lang'] = lang
    return redirect(request.referrer or url_for('index'))

# --- Background Task Simulation (In place of Celery for Preview) ---
def run_recon_worker(job_id, target_domain):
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
                job.progress = p
                db.session.commit()
            
            results = engine.run_all(update_progress)
            
            # Save results to DB
            job.subdomains_count = len(results['subdomains'])
            job.urls_count = len(results['urls'])
            job.open_ports_count = len(results['open_ports'])
            job.result_file_path = os.path.join(f'job_{job_id}', 'results.json')
            
            # Store some results in ReconResult table for quick viewing
            for sub in results['subdomains'][:50]:
                res = ReconResult(job_id=job.id, data_type='subdomain', data_value=sub)
                db.session.add(res)
            
            for port in results['open_ports']:
                res = ReconResult(job_id=job.id, data_type='port', data_value=port)
                db.session.add(res)
                
            job.status = 'completed'
            job.completed_at = datetime.utcnow()
            db.session.commit()
            
        except Exception as e:
            print(f"Error in recon job {job_id}: {str(e)}")
            job.status = 'failed'
            db.session.commit()

# --- Routes ---

@app.route('/')
def index():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    return redirect(url_for('auth.login'))

@app.route('/dashboard')
@login_required
def dashboard():
    jobs = ReconJob.query.filter_by(user_id=current_user.id).order_by(ReconJob.created_at.desc()).all()
    return render_template('dashboard.html', jobs=jobs)

@app.route('/new_recon', methods=['GET', 'POST'])
@login_required
def new_recon():
    if request.method == 'POST':
        target = request.form.get('target_domain')
        if not target:
            flash('Target domain is required.', 'error')
            return redirect(url_for('new_recon'))
        
        # Simple validation
        if " " in target or "." not in target:
            flash('Invalid domain format.', 'error')
            return redirect(url_for('new_recon'))

        new_job = ReconJob(user_id=current_user.id, target_domain=target, status='pending')
        db.session.add(new_job)
        db.session.commit()
        
        # Start background task (Thread for preview, Celery would go here)
        threading.Thread(target=run_recon_worker, args=(new_job.id, target)).start()
        
        flash('Recon scan started!', 'success')
        return redirect(url_for('dashboard'))
        
    return render_template('new_recon.html')

@app.route('/job/<int:job_id>')
@login_required
def view_job(job_id):
    job = ReconJob.query.get_or_404(job_id)
    if job.user_id != current_user.id:
        flash('Unauthorized access.', 'error')
        return redirect(url_for('dashboard'))
    
    results = ReconResult.query.filter_by(job_id=job.id).all()
    return render_template('result.html', job=job, results=results)

@app.route('/api/job/<int:job_id>/status')
@login_required
def job_status(job_id):
    job = ReconJob.query.get_or_404(job_id)
    return jsonify({
        'status': job.status,
        'progress': job.progress,
        'subdomains_count': job.subdomains_count,
        'urls_count': job.urls_count,
        'open_ports_count': job.open_ports_count
    })

@app.route('/api/job/<int:job_id>/download/<fmt>')
@login_required
def download_result(job_id, fmt):
    job = ReconJob.query.get_or_404(job_id)
    if job.user_id != current_user.id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    filename = 'results.json' if fmt == 'json' else 'report.html'
    directory = os.path.join(app.config['OUTPUT_FOLDER'], f'job_{job_id}')
    return send_from_directory(directory, filename)

@app.route('/case_study')
def case_study():
    return render_template('case_study.html')

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(host='0.0.0.0', port=3000, debug=True)
