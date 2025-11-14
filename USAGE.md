# Portal Fuzzer - Quick Usage Guide

**by Ignacio Menarguez | Menárguez_IA_Solutions**

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Open on Device
- **iOS**: Press `i` in terminal
- **Android**: Press `a` in terminal
- **Web**: Press `w` in terminal
- **Mobile Device**: Scan QR code with Expo Go app

## Using the Port Scanner

### Basic Scan
1. Navigate to "Port Scanner" tab
2. Enter target IP or hostname (e.g., `192.168.1.1` or `example.com`)
3. Select scan profile:
   - **Quick**: 10 most common ports (~5 seconds)
   - **Top 1000**: Top 1000 ports (~30 seconds)
   - **Full**: All 65535 ports (limited to 100 for demo)
4. Check "I am authorized to scan this target"
5. Tap "Start Scan"
6. Watch real-time progress
7. View results table with open ports

### Custom Ports
Instead of using a profile, enter custom ports in the format:
```
80,443,8080,3000
```

### Results Interpretation
- **Port**: The port number
- **Protocol**: tcp or udp
- **State**: open, closed, or filtered
- **Service**: Identified service (e.g., http, ssh)

## Using the Web Fuzzer

### Basic Fuzzing
1. Navigate to "Web Fuzzer" tab
2. Enter target URL (must start with `http://` or `https://`)
   - Example: `https://example.com`
3. Select wordlist size:
   - **Small**: ~33 paths (fastest)
   - **Medium**: ~100 paths (balanced)
   - **Large**: ~200+ paths (thorough)
4. Configure options:
   - **Depth**: Directory traversal depth (1-3)
   - **Concurrency**: Parallel requests (5 recommended)
5. Enter file extensions to test (comma-separated):
   ```
   php,html,txt,js
   ```
6. Enter status codes to display:
   ```
   200,301,302,403
   ```
7. Check "I am authorized to fuzz this target"
8. Tap "Start Fuzzing"

### Results Interpretation
- **Path**: Discovered directory or file
- **Status**: HTTP status code
  - 200: OK (found)
  - 301/302: Redirect
  - 403: Forbidden (exists but access denied)
  - 404: Not found
- **Size**: Content length in KB
- **Time**: Response time in milliseconds

## Viewing History

### Access Past Jobs
1. Navigate to "History" tab
2. View all completed scans and fuzzing jobs
3. Pull down to refresh the list

### Export Results
1. Find the job you want to export
2. Tap "Export" button
3. Choose where to save or share the JSON file
4. The file contains:
   - Job metadata (type, target, timestamps)
   - All results (ports or paths found)

### Delete Jobs
1. Find the job you want to remove
2. Tap "Delete" button
3. Confirm deletion
4. Job and all results are permanently removed

## Important Notes

### Authorization Required
Always check the "I am authorized" checkbox. This serves as a reminder that:
- You own the target system, OR
- You have written permission to test, OR
- You're scanning your own infrastructure

### Private IP Protection
The app automatically blocks private IP ranges:
- 10.0.0.0/8
- 172.16.0.0/12
- 192.168.0.0/16
- 127.0.0.0/8

You must check the authorization box to scan these ranges.

### Rate Limiting
The app implements rate limiting to:
- Prevent abuse
- Protect target systems
- Comply with ethical guidelines

If you encounter rate limits, wait a few minutes before trying again.

### Logging
All activities are logged including:
- Timestamp of scan
- Target IP/URL
- Your IP address
- Job configuration
- Results found

This creates an audit trail for compliance and accountability.

## Troubleshooting

### "Failed to start scan"
- Check internet connection
- Verify target is accessible
- Ensure authorization checkbox is checked
- Try again in a few minutes (rate limiting)

### No results found
- Target may be blocking scans (firewall)
- Ports may actually be closed
- Try different scan profile
- Check target is correct

### App crashes or freezes
- Restart the app
- Clear app cache
- Reinstall if necessary
- Check for app updates

### Export not working
- Grant file system permissions
- Check device storage space
- Try exporting to different location

## Best Practices

### Before Scanning
1. ✅ Verify you have authorization
2. ✅ Document the scope of testing
3. ✅ Notify relevant parties
4. ✅ Have incident response plan ready
5. ✅ Review applicable laws and regulations

### During Scanning
1. 🎯 Start with quick scans
2. 🎯 Monitor system impact
3. 🎯 Be respectful of target resources
4. 🎯 Stop if unexpected behavior occurs
5. 🎯 Document all findings

### After Scanning
1. 📋 Export and save results
2. 📋 Share findings with appropriate parties
3. 📋 Delete sensitive data when no longer needed
4. 📋 Follow responsible disclosure practices
5. 📋 Archive reports for compliance

## Legal Disclaimer

This tool is for **authorized security testing only**. Unauthorized use may violate:
- Computer Fraud and Abuse Act (CFAA) - USA
- Computer Misuse Act - UK
- Similar laws in other jurisdictions

**Always obtain proper authorization before testing.**

## Support

For issues or questions:
- Review the main README.md
- Check the troubleshooting section
- Ensure you're using the latest version

## Quick Reference

### Common Ports
- 21: FTP
- 22: SSH
- 23: Telnet
- 25: SMTP
- 80: HTTP
- 443: HTTPS
- 3306: MySQL
- 3389: RDP
- 5432: PostgreSQL
- 8080: HTTP Alternate

### HTTP Status Codes
- 200: OK
- 201: Created
- 301: Moved Permanently
- 302: Found (Temporary Redirect)
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Internal Server Error

### Keyboard Shortcuts (Dev Mode)
- `i`: Open iOS simulator
- `a`: Open Android emulator
- `w`: Open in web browser
- `r`: Reload app
- `m`: Toggle menu
