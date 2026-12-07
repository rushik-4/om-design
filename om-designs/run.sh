#!/bin/sh
[ -f .env ] || python3 setup.py
python3 app.py
