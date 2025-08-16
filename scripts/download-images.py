import os
import requests
from pathlib import Path
import time

"""
Product Image Downloader for ECS Service Connect Demo

Images downloaded from Lorem Picsum (https://picsum.photos/)
License: Creative Commons (CC0) - Public Domain
Attribution: Images provided by Unsplash photographers via Lorem Picsum
Usage: Free for commercial and non-commercial use without attribution required
More info: https://picsum.photos/

Note: These are placeholder images for demonstration purposes only.
"""

# Create images directory
images_dir = Path("../images")
images_dir.mkdir(exist_ok=True)

# Create attribution file
with open(images_dir / "ATTRIBUTION.txt", "w") as f:
    f.write("""Product Images Attribution

Images downloaded from Lorem Picsum (https://picsum.photos/)
License: Creative Commons (CC0) - Public Domain
Source: Unsplash photographers via Lorem Picsum API
Usage: Free for commercial and non-commercial use
No attribution required but appreciated

These images are used for demonstration purposes in the ECS Service Connect demo.
""")

# Download placeholder images for products 1-500
for i in range(1, 501):
    image_url = f"https://picsum.photos/300/200?random={i}"
    image_path = images_dir / f"product_{i}.jpg"
    
    if not image_path.exists():
        for attempt in range(3):
            try:
                response = requests.get(image_url, timeout=10)
                if response.status_code == 200:
                    with open(image_path, 'wb') as f:
                        f.write(response.content)
                    print(f"Downloaded product_{i}.jpg")
                    break
                else:
                    print(f"Attempt {attempt + 1} failed for product_{i}.jpg (status: {response.status_code})")
            except Exception as e:
                print(f"Attempt {attempt + 1} error for product_{i}.jpg: {e}")
            
            if attempt < 2:
                time.sleep(1)
    else:
        print(f"product_{i}.jpg already exists")

print("Image download complete!")