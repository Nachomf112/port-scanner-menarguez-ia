# Port Scanner & Web Fuzzer — Menarguez-IA Solutions

**by Ignacio Menarguez | Menarguez-IA Solutions**

A professional-grade mobile security testing application for authorized penetration testing and vulnerability assessment.

![Version](https://img.shields.io/badge/version-1.0.0-green.svg)
![Platform](https://img.shields.io/badge/platform-iOS%20%7C%20Android%20%7C%20Web-blue.svg)
![License](https://img.shields.io/badge/license-Educational%20Use%20Only-red.svg)

## ⚠️ LEGAL & ETHICS WARNING

**IMPORTANT: This tool is for AUTHORIZED security testing ONLY.**

- **Only scan systems you own** or have explicit written permission to test
- Unauthorized port scanning and web fuzzing may be **illegal** in your jurisdiction
- You are **solely responsible** for ensuring compliance with all applicable laws
- The developers assume **no liability** for misuse
- All activities are **logged** with anonymized IP addresses (GDPR compliant)
- Excessive or abusive scanning may result in service termination

Unauthorized access to computer systems is illegal under laws such as the Computer Fraud and Abuse Act (CFAA) in the United States and similar legislation worldwide.

📖 **Read [SECURITY_AND_COMPLIANCE.md](./SECURITY_AND_COMPLIANCE.md) for comprehensive legal, privacy, and security documentation including:**
- GDPR compliance & data protection
- Row Level Security policies
- Input validation & SSRF protection
- Vulnerability disclosure policy
- Testing guide with authorized targets

## 🎯 Overview

Port Scanner & Web Fuzzer is a comprehensive mobile application designed for security professionals to perform authorized security assessments on their own infrastructure or with explicit client authorization. The app features:

### Two Core Tools

1. **Port Scanner** - Network reconnaissance and port enumeration
   - Multiple scan profiles (Quick, Top 1000, Full TCP)
   - Custom port ranges
   - Service detection
   - Real-time progress tracking
   - Export results to JSON

2. **Web Fuzzer** - Directory and file discovery
   - Multiple wordlist sizes (Small, Medium, Large)
   - Configurable depth and concurrency
   - File extension testing
   - Status code filtering
   - Response time and size tracking
   - Export results to JSON

## 🏗️ Tech Stack

### Frontend
- **Expo** - React Native framework
- **Expo Router** - File-based navigation
- **TypeScript** - Type safety
- **Lucide React Native** - Icons

### Backend
- **Supabase** - Backend-as-a-Service
- **Edge Functions** - Serverless compute
- **PostgreSQL** - Database with Row Level Security
- **Real-time Subscriptions** - Live progress updates

### Design
- **Dark Theme** - Black background with neon green accents (#00ff41)
- **Glassmorphism** - Frosted glass card effects
- **Monospace Typography** - Hacker aesthetic
- **Responsive Design** - Works on all screen sizes

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Expo CLI installed (`npm install -g expo-cli`)
- iOS Simulator (for iOS development) or Android Emulator (for Android development)

### Installation

1. Clone or download this project

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Run on your device:
   - **iOS**: Press `i` to open iOS simulator
   - **Android**: Press `a` to open Android emulator
   - **Web**: Press `w` to open in browser (RECOMMENDED for first test)
   - **Physical Device**: Scan the QR code with Expo Go app

### Testing the App

1. **Open in browser** (press `w` after starting dev server)
2. **Open browser console** (F12 or Ctrl+Shift+I / Cmd+Option+I)
3. **Go to Console tab** to see debug logs
4. **Try a scan** with `scanme.nmap.org` (authorized test server)
5. **Check History tab** to see all completed jobs

> 💡 **Tip**: If results don't appear immediately, wait 10-15 seconds and check the **History** tab. Pull down to refresh the list.

> 🔧 **Troubleshooting**: If you don't see results, check [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for detailed debugging steps.

## 📱 Usage Guide

### First Launch

When you first launch the app, you'll see a legal disclaimer that you must accept to proceed. This ensures you understand the ethical and legal implications of using security testing tools.

### Port Scanner Tab

1. **Enter Target**: Type the IP address or hostname you're authorized to scan
2. **Select Scan Profile**:
   - **Quick**: Scans 10 most common ports (~5 seconds)
   - **Top 1000**: Scans top 1000 ports (~30 seconds)
   - **Full**: Scans all 65535 ports (limited to 100 for demo)
3. **Optional**: Enter custom ports (e.g., "80,443,8080")
4. **Authorization**: Check "I am authorized to scan this target"
5. **Start Scan**: Press the green "Start Scan" button
6. **Monitor Progress**: Watch the real-time progress bar
7. **View Results**: See open ports, protocols, states, and services
8. **Export**: Results are automatically saved to History

### Web Fuzzer Tab

1. **Enter Target URL**: Type the full URL (must start with http:// or https://)
2. **Select Wordlist**:
   - **Small**: ~33 common paths (fast)
   - **Medium**: ~100 paths (moderate)
   - **Large**: ~200+ paths (thorough)
3. **Configure Options**:
   - **Depth**: Directory traversal depth (1-3 recommended)
   - **Concurrency**: Parallel requests (5 recommended)
   - **Extensions**: File extensions to try (e.g., "php,html,txt")
   - **Status Filters**: HTTP codes to show (e.g., "200,301,302,403")
4. **Authorization**: Check "I am authorized to fuzz this target"
5. **Start Fuzzing**: Press the green "Start Fuzzing" button
6. **Monitor Progress**: Watch the real-time progress bar
7. **View Results**: See discovered paths, status codes, sizes, and response times
8. **Export**: Results are automatically saved to History

### History Tab

1. **View Past Jobs**: All completed scans and fuzzing jobs
2. **Pull to Refresh**: Swipe down to reload the list
3. **Export Results**: Tap "Export" to save results as JSON
4. **Delete Jobs**: Tap "Delete" to remove job and all results
5. **Share Results**: Use your device's share menu to send exported files

## 🔒 Security Features

### GDPR-Compliant Privacy
- **IP Anonymization**: Last octet removed before storage (e.g., `192.168.1.0`)
- **Daily Hashing**: Statistical analysis without storing full IPs
- **Automatic Deletion**: 30-day retention for scans, 90-day for audit logs
- **Data Minimization**: Only essential metadata collected
- **Your Rights**: Access, deletion, portability under GDPR Art. 15-21

### Rate Limiting
- Automatic rate limiting on Edge Functions (5-10 req/sec)
- Prevents abuse and excessive requests
- Protects both client and target systems
- Concurrent scan limits enforced

### SSRF Protection
- Blocks private IP ranges (10.x, 192.168.x, 172.16-31.x, localhost)
- URL validation and normalization
- Protocol restrictions (HTTP/HTTPS only)
- Hostname length validation

### Content Security Policy (CSP)
- Strict CSP headers prevent XSS attacks
- Permissions-Policy disables unused APIs
- X-Frame-Options prevents clickjacking
- HSTS enforces HTTPS connections

### Row Level Security (RLS)
- Database access controlled by RLS policies
- Users can only access their own jobs
- Service role isolated for Edge Functions
- Audit logs restricted to service role
- See [SECURITY_AND_COMPLIANCE.md](./SECURITY_AND_COMPLIANCE.md) for SQL examples

## 🎨 Design Philosophy

The app embraces a modern hacker aesthetic with:

- **Dark Mode**: Pure black (#000000) background reduces eye strain
- **Neon Green**: High-contrast primary color (#00ff41) for visibility
- **Glassmorphism**: Semi-transparent cards with backdrop blur
- **Monospace Fonts**: Technical, terminal-inspired typography
- **Smooth Animations**: Micro-interactions for polish
- **Responsive Layout**: Adapts to all screen sizes

## 📊 Database Schema

### Tables

#### `jobs`
Stores all scanning/fuzzing job metadata
- Job type (port_scan or web_fuzz)
- Target information
- Status and progress tracking
- Configuration parameters
- Timestamps and requester IP

#### `port_scan_results`
Individual port scan findings
- Host, port, protocol
- State (open/closed/filtered)
- Service identification
- Version information

#### `web_fuzz_results`
Web fuzzing discoveries
- Path discovered
- HTTP status code
- Content length
- Response time

## 🛠️ Development

### Project Structure

```
portal-fuzzer/
├── app/
│   ├── (tabs)/          # Tab screens
│   │   ├── index.tsx    # Port Scanner
│   │   ├── fuzzer.tsx   # Web Fuzzer
│   │   └── history.tsx  # Job History
│   └── _layout.tsx      # Root layout
├── components/          # Reusable components
│   ├── DisclaimerModal.tsx
│   ├── GlassCard.tsx
│   └── JobStatus.tsx
├── constants/
│   └── theme.ts         # Design tokens
├── lib/
│   └── supabase.ts      # Supabase client
├── supabase/
│   ├── functions/       # Edge Functions
│   │   ├── port-scanner/
│   │   └── web-fuzzer/
│   └── migrations/      # Database migrations
└── package.json
```

### Edge Functions

The app uses Supabase Edge Functions for backend processing:

- **port-scanner**: Performs TCP/UDP port scanning
- **web-fuzzer**: Discovers hidden directories and files

Both functions implement:
- Input validation
- Private IP protection
- Rate limiting
- Progress tracking
- Result persistence

### Building for Production

#### iOS
```bash
expo build:ios
```

#### Android
```bash
expo build:android
```

#### Web
```bash
npm run build:web
```

## 📝 Environment Variables

The app uses the following environment variables (configured in `app.json`):

- `EXPO_PUBLIC_SUPABASE_URL` - Supabase project URL
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key

## 🐛 Troubleshooting

### "Failed to start scan/fuzz"
- Check your internet connection
- Verify the target is accessible
- Ensure you've checked the authorization checkbox

### "Scanning private IP ranges requires authorization"
- This is a safety feature
- Check "I am authorized" if you own the target
- Do not bypass this for systems you don't own

### Results not appearing
- Wait for the progress bar to reach 100%
- Check the History tab for completed jobs
- Pull to refresh in History tab

### Export not working
- Ensure file system permissions are granted
- Try again or restart the app
- Check device storage space

## 📚 References

### Security Testing Resources
- [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [SANS Penetration Testing](https://www.sans.org/cyber-security-courses/ethical-hacking-penetration-testing/)

### Legal & Compliance
- [Computer Fraud and Abuse Act (CFAA)](https://www.justice.gov/criminal-ccips/computer-fraud-and-abuse-act)
- [Penetration Testing Execution Standard (PTES)](http://www.pentest-standard.org/)
- [Bug Bounty Program Guidelines](https://www.bugcrowd.com/resources/guides/bug-bounty-disclosure/)

### Technical Documentation
- [Expo Documentation](https://docs.expo.dev/)
- [Supabase Documentation](https://supabase.com/docs)
- [React Native Documentation](https://reactnative.dev/docs/getting-started)

## ⚖️ License

This software is provided for **educational and authorized testing purposes only**. By using this software, you agree to:

1. Only use it on systems you own or have written permission to test
2. Comply with all applicable local, state, and federal laws
3. Accept full responsibility for your actions
4. Not hold the developers liable for any misuse or damage

## 🤝 Disclaimer

This tool is provided "as is" without warranty of any kind. The developers and contributors are not responsible for any damage, legal issues, or consequences resulting from the use or misuse of this software.

Always obtain proper authorization before conducting any security testing activities.

---

**Developed by Ignacio Menarguez | Menarguez-IA Solutions**

**Remember: With great power comes great responsibility. Use ethically and legally.**
