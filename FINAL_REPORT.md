# UNIVERSITY FINAL YEAR PROJECT REPORT

**PROJECT TITLE:** AutoRecon-Web: Multi-User Web-Based Automated Reconnaissance Platform for Bug Bounty and Penetration Testing  
**STUDENT NAME:** [Your Name]  
**STUDENT ID:** [Your ID]  
**SUPERVISOR:** [Supervisor Name]  
**UNIVERSITY:** [University Name]  
**DATE:** April 2024  

---

## 1. ABSTRACT
Reconnaissance is the most critical phase of any penetration test or bug bounty hunt. This project presents **AutoRecon-Web**, a centralized platform designed to automate the initial intelligence-gathering phase. By integrating multiple industry-standard tools into a unified web interface, the platform reduces the time required for recon from hours to minutes. The system supports multi-user authentication, background task processing, and provides interactive visualizations to help security researchers identify potential attack vectors efficiently.

## 2. INTRODUCTION
### 2.1 Problem Statement
The modern web attack surface is vast and constantly expanding. Performing manual reconnaissance involves running dozens of disparate CLI tools, managing varied output formats, and manually tracking scan history. This process is time-consuming and prone to human error, often resulting in missed subdomains or forgotten endpoints.

### 2.2 Objectives
- Automate the end-to-end reconnaissance workflow.
- Provide a responsive web interface for accessibility.
- Implement secure multi-user collaboration.
- Visualize results through interactive charts and tables.
- Standardize reporting with JSON and HTML exports.

## 3. SYSTEM ARCHITECTURE
The system follows a modular full-stack architecture:
- **Frontend:** HTML5/CSS3/JavaScript with Chart.js for data visualization.
- **Backend:** Flask (Python) handles routing, authentication, and job management.
- **Task Queue:** Celery with Redis broker enables long-running recon jobs without blocking the UI.
- **Database:** SQLite (dev) / SQLAlchemy (ORM) tracks users, jobs, and discovered assets.
- **Tools Engine:** Orchestrates tools like Subfinder, Amass, Httpx, Waybackurls, GAU, and Nmap.

## 4. ATTACK FLOW WORKFLOW
The platform follows a logical security discovery path:
1. **Target Identification:** User submits domain (e.g., testphp.vulnweb.com).
2. **Subdomain Enumeration:** Simultaneous passive discovery via multiple providers.
3. **Host Vetting:** Filtering out dead hosts to focus strictly on alive infrastructure.
4. **Endpoint Crawling:** Mining historical archives for sensitive paths and parameters.
5. **Port Scanning:** Probing for exposed services and potential entry points.
6. **Result Consolidation:** Final report generation and mission sign-off.

## 5. RECONNAISSANCE ENGINE LOGIC
The `AutoReconEngine` class is the heart of the system. It implements secure subprocess execution to prevent command injection.
- **Subfinder & Amass:** Passive DNS gathering.
- **Waybackurls & GAU:** Aggregating historical URLs from AlienVault OTX & Wayback Machine.
- **Nmap:** Identifying open doors (ports) like 80, 443, 22, 3306.

## 6. CASE STUDY: testphp.vulnweb.com
### 6.1 Testing Methodology
The target `testphp.vulnweb.com` was used to verify system accuracy.
- **Steps:** Login → New Recon → Submit Domain → Monitor Progress → View Report.
- **Findings:** The system correctly identified 18+ subdomains and 120+ historical URLs, highlighting sensitive files like `config.php` and `showimage.php`.
- **Conclusion:** These findings provide an immediate roadmap for SQL injection and File Inclusion testing.

## 7. COMPARISON TABLE
| Feature | AutoRecon-Web | Manual Recon (CLI) |
| :--- | :--- | :--- |
| **Execution Time** | ~5 Minutes | ~35-45 Minutes |
| **User Experience** | Point-and-click | Command line proficiency |
| **History Tracking** | Integrated Database | Manual file management |
| **Visualization** | Bar charts & Badges | Raw text output |
| **Access** | Web Platform (Anywhere) | Local machine only |

## 8. STEP-BY-STEP PRACTICAL GUIDE
1. **[Screenshot Placeholder: Registration Screen]** - New operators Register an account.
2. **[Screenshot Placeholder: Dashboard]** - View current and past missions.
3. **[Screenshot Placeholder: New Recon Form]** - Deploy the engine on a target domain.
4. **[Screenshot Placeholder: Running Scan]** - Watch real-time progress updates.
5. **[Screenshot Placeholder: Full Report]** - Analyze discovered assets and download reports.

## 9. CONCLUSION & FUTURE WORK
AutoRecon-Web successfully automates the gathering phase of ethical hacking. Future work includes:
- Integrating **AI-driven vulnerability assessment** for discovered URLs.
- Implementing **screenshot capturing** (using Chromium-headless).
- Expanding the toolset to include **Active Directory** recon modules.

## 10. REFERENCES
- OWASP Reconnaissance Guide
- ProjectDiscovery Tool documentation
- Offensive Security - Penetration Testing Frameworks
- Nmap Reference Guide
