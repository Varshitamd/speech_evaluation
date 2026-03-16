try:
    import sys
    import os
    # Add parent of app (which is backend) to sys.path
    backend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    if backend_path not in sys.path:
        sys.path.append(backend_path)
    
    import stt  # type: ignore
    import romaji  # type: ignore
    import word_match  # type: ignore
    import pronunciation  # type: ignore
    print("SUCCESS: Imports work!")
except Exception as e:
    print(f"FAILURE: {e}")
