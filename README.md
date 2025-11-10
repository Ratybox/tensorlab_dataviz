# ChatIO

Real-Time Chat Application with Django and Next.js

## Setup Instructions

To set up the project, follow these steps:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/chatio.git
   cd chatio
   ```

2. **Create a virtual environment:**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows use `venv\Scripts\activate`
   ```

3. **Install the required packages:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run database migrations:**
   ```bash
   python manage.py migrate
   ```

5. **Start the Daphne server:**
   ```bash
   daphne -p 8000 yourproject.asgi:application
   ```

6. **Run the development server (optional):**
   ```bash
   python manage.py runserver
   ```

7. **Access the application:**
   Open your browser and go to `http://localhost:3000`.

## Additional Information

- Ensure you have Python 3.x and Django installed.
- For more details on configuration, refer to the documentation.
