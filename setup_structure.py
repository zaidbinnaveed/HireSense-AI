import os

dirs = [
    "hiresense/core",
    "hiresense/models",
    "hiresense/data",
    "hiresense/utils"
]

for d in dirs:
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, "__init__.py"), "w") as f:
        pass

with open("hiresense/__init__.py", "w") as f:
    pass

print("Structure created")
