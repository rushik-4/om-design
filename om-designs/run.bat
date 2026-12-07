@echo off
if not exist .env python setup.py
python app.py
