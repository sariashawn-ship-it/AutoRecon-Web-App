# AutoRecon-Web

**Multi-User Web-Based Automated Reconnaissance Platform**

This is a complete full-stack application for automated penetration testing and Bug Bounty reconnaissance.

## Features
- **Secure Authentication**: Register and login to manage your own scans.
- **Automated Engine**: Integrates Subfinder, Amass, Httpx, Waybackurls, GAU, and Nmap.
- **Visual Dashboard**: Real-time status updates and progress tracking.
- **Rich Reports**: Bar charts, summary cards, and tables.
- **Export Options**: Download results in JSON or HTML formats.
- **Case Study**: Built-in documentation for testing against vulnerable targets.

## Setup Instructions (Kali Linux/Ubuntu)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd recon-platform
   ```

2. **Run the Setup Script**
   This script installs Python dependencies, Go, and all recon tools.
   ```bash
   chmod +x setup.sh
   ./setup.sh
   ```

3. **Start Services**
   ```bash
   # Start Redis (Required for Celery)
   sudo service redis-server start
   
   # Setup Database
   python3 -c "from app import db, app; with app.app_context(): db.create_all()"
   
   # Start the Application
   python3 app.py
   ```

4. **Access the Web Interface**
   Open your browser and navigate to `http://localhost:3000`

## Tools Integrated
- **Subfinder**: Subdomain discovery from multiple sources.
- **Amass**: Extensive passive subdomain enumeration.
- **Httpx**: Fast host filtering and alive check.
- **Waybackurls**: Historical endpoint discovery.
- **GAU**: Fetch known URLs from AlienVault OTX, Wayback, and CommonCrawl.
- **Nmap**: Service and port identification.

## Disclaimer
This tool is for educational purposes and authorized penetration testing only. Never run this against targets without explicit permission.
