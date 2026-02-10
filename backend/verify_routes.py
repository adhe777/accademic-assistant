from main import app
from fastapi.routing import APIRoute

print("Successfully imported app.")
print("Routes:")
for route in app.routes:
    if isinstance(route, APIRoute):
        print(f"Path: {route.path}, Name: {route.name}, Methods: {route.methods}")
