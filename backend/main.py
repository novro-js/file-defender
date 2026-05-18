import os
import tempfile
import requests
import json
from fastapi import FastAPI, File, UploadFile, Form
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = FastAPI()

@app.get("/")
def read_root():
    return {"Hello": "World"}

@app.post("/scan/file")
async def scan_file(file: UploadFile = File(...)):
    # Save the uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False) as temp_file:
        temp_file.write(await file.read())
        temp_file_path = temp_file.name

    # Scan the file using VirusTotal API
    api_key = os.getenv("VIRUSTOTAL_API_KEY")
    url = 'https://www.virustotal.com/vtapi/v2/file/scan'
    params = {'apikey': api_key}
    
    with open(temp_file_path, 'rb') as f:
        files = {'file': (file.filename, f)}
        response = requests.post(url, files=files, params=params)
    
    # Remove the temporary file
    os.unlink(temp_file_path)
    
    # Return the response from VirusTotal
    return response.json()

@app.post("/scan/url")
async def scan_url(url: str = Form(...)):
    # Scan the URL using VirusTotal API
    api_key = os.getenv("VIRUSTOTAL_API_KEY")
    vt_url = 'https://www.virustotal.com/vtapi/v2/url/scan'
    params = {'apikey': api_key, 'url': url}
    response = requests.post(vt_url, params=params)
    
    # Return the response from VirusTotal
    return response.json()