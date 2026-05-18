# File Defender Backend

This is the backend service for the File Defender application. It provides APIs for file scanning and URL scanning.

## Features

- File Scanning: Scans uploaded files for malware.
- URL Scanning: Scans URLs for phishing and malware.

## Technologies Used

- Python
- FastAPI
- Uvicorn
- python-multipart
- python-dotenv
- requests

## Setup

1. Clone the repository.
2. Navigate to the `backend` directory.
3. Create a virtual environment: `python -m venv venv`
4. Activate the virtual environment:
   - On Windows: `venv\Scripts\activate`
   - On macOS and Linux: `source venv/bin/activate`
5. Install the dependencies: `pip install -r requirements.txt`
6. Create a `.env` file and add your API keys:
   ```
   VIRUSTOTAL_API_KEY=your_virustotal_api_key_here
   METASCAN_API_KEY=your_metascan_api_key_here
   ```
7. Run the application: `uvicorn main:app --reload`

## API Endpoints

- `POST /scan/file`: Upload a file for scanning.
- `POST /scan/url`: Scan a URL.

## License

This project is licensed under the MIT License.