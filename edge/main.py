import cv2
import requests
import json
import time
import random

# --- CONFIGURATION ---
API_ENDPOINT = "http://localhost:3000/api/potholes" # Change to production URL for real deployment
BUS_ROUTE_ID = "21G"
BUS_ID = "CHN-BUS-7822"
CONFIDENCE_THRESHOLD = 0.65

# Simulated YOLOv8 Detection Logic
# In real RPi: import ultralytics import YOLO
# model = YOLO('pothole_v8n_optimized.onnx')

def run_inference(frame):
    """
    Simulates YOLO inference logic.
    Returns: list of detections (lat, lon, confidence, bbox_size)
    """
    # Simulate a detection every 10 seconds with 10% chance
    if random.random() < 0.1:
        return [{
            "confidence": random.uniform(0.7, 0.95),
            "bbox_size": random.randint(1000, 40000)
        }]
    return []

def capture_and_monitor():
    print(f"--- STARTING POTHOLE MONITORING [BUS: {BUS_ID} | ROUTE: {BUS_ROUTE_ID}] ---")
    
    # In real RPi: cap = cv2.VideoCapture(0)
    
    try:
        while True:
            # 1. Capture Frame (Simulated)
            # ret, frame = cap.read()
            # if not ret: break
            
            # 2. Run YOLO Inference
            # results = model(frame, imgsz=320) # Optimized small size for RPi
            detections = run_inference(None)
            
            for det in detections:
                if det['confidence'] > CONFIDENCE_THRESHOLD:
                    print(f"[!] POTHOLE DETECTED: {det['confidence']:.2f} confidence")
                    
                    # 3. Get GPS Data (Simulated for this demo)
                    # For real RPi, use 'gpsd' or serial library for NMEA data
                    # Constrain to Chennai land areas to avoid water bodies
                    # Safe bounds: Lat 13.0-13.15, Lon 80.10-80.25 (avoids Bay of Bengal to the east)
                    lat = random.uniform(13.0, 13.15)
                    lon = random.uniform(80.10, 80.25)
                    
                    # 4. Payload Construction
                    payload = {
                        "latitude": lat,
                        "longitude": lon,
                        "confidence": det['confidence'],
                        "bboxSize": det['bbox_size'],
                        "busRouteId": BUS_ROUTE_ID,
                        "busId": BUS_ID,
                        "imageUrl": "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?q=80&w=1000"
                    }
                    
                    # 5. Send to Cloud
                    try:
                        response = requests.post(API_ENDPOINT, json=payload, timeout=5)
                        if response.status_code == 201:
                            print(f"[SUCCESS] Uploaded detection. Cloud ID: {response.json().get('id')}")
                        elif response.status_code == 200:
                            print(f"[SKIP] {response.json().get('message')}")
                    except Exception as e:
                        print(f"[ERROR] Failed to connect to server: {e}")
            
            # Control inference rate (avoid CPU thermal throttling on Pi)
            time.sleep(2) 
            
    except KeyboardInterrupt:
        print("\n--- SHUTTING DOWN MONITOR ---")
    finally:
        # cap.release()
        pass

if __name__ == "__main__":
    capture_and_monitor()
