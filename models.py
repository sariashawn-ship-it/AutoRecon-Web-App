from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(64), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    
    jobs = db.relationship('ReconJob', backref='owner', lazy='dynamic')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class ReconJob(db.Model):
    __tablename__ = 'recon_jobs'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    target_domain = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(20), default='pending') # pending, running, completed, failed
    progress = db.Column(db.Integer, default=0) # 0 to 100
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    started_at = db.Column(db.DateTime)
    completed_at = db.Column(db.DateTime)
    
    result_file_path = db.Column(db.String(512))
    subdomains_count = db.Column(db.Integer, default=0)
    urls_count = db.Column(db.Integer, default=0)
    open_ports_count = db.Column(db.Integer, default=0)
    
    results = db.relationship('ReconResult', backref='job', lazy='dynamic', cascade="all, delete-orphan")

class ReconResult(db.Model):
    __tablename__ = 'recon_results'
    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey('recon_jobs.id'), nullable=False)
    data_type = db.Column(db.String(50)) # subdomain, url, port, technology
    data_value = db.Column(db.Text)
    discovered_at = db.Column(db.DateTime, default=datetime.utcnow)
