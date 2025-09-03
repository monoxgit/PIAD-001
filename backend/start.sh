#!/bin/bash
# Run database population
python populate_db.py
# Start the server
uvicorn main:app --host 0.0.0.0 --port 8000
