"""
AgriAssist-XAI Production Single-Command Server Launcher.
Starts FastAPI backend server serving both API endpoints (/api/v1/...) and built React UI (/).
"""

import sys, os, subprocess
import uvicorn

def main():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    dist_dir = os.path.join(root_dir, "frontend", "dist")

    if not os.path.exists(dist_dir):
        print("Building React frontend production bundle...")
        subprocess.run(
            ["powershell", "-Command", "Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass; cd frontend; npm run build"],
            cwd=root_dir, check=True
        )

    print("=" * 80)
    print("AGRIASSIST-XAI PRODUCTION SERVER RUNNING")
    print("API Documentation: http://localhost:8000/docs")
    print("Web Application UI: http://localhost:8000/")
    print("=" * 80)

    uvicorn.run("api.app:app", host="0.0.0.0", port=8000, reload=False)

if __name__ == "__main__":
    main()
