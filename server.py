import json
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / 'data'
DATA_DIR.mkdir(exist_ok=True)

app = Flask(__name__)
CORS(app)
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{DATA_DIR / 'database.sqlite'}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

class UserData(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(50), unique=True, nullable=False)
    value = db.Column(db.Text, nullable=False)

with app.app_context():
    db.create_all()

def get_data(key, default):
    record = UserData.query.filter_by(key=key).first()
    if record:
        try:
            return json.loads(record.value)
        except:
            return default
    return default

def set_data(key, data):
    record = UserData.query.filter_by(key=key).first()
    val_str = json.dumps(data, ensure_ascii=False)
    if record:
        record.value = val_str
    else:
        new_record = UserData(key=key, value=val_str)
        db.session.add(new_record)
    db.session.commit()

DEFAULT_TASKS = [
    {'id': 'deepBreath', 'label': '5-minute deep breathing', 'hint': 'inhale 4s, hold 4s, exhale 6s', 'done': False},
    {'id': 'boxBreath', 'label': 'Box breathing session', 'hint': 'follow 4-4-4-4 rhythm', 'done': False},
    {'id': 'gratitude', 'label': 'Write three things you are grateful for', 'hint': 'capture them in the journal', 'done': False},
    {'id': 'mindfulBreak', 'label': 'Take a short mindful break', 'hint': 'stretch or step outside for 3 minutes', 'done': False}
]

@app.route('/api/tasks', methods=['GET', 'POST'])
def tasks_api():
    if request.method == 'GET':
        return jsonify(get_data('tasks', DEFAULT_TASKS))
    payload = request.get_json(silent=True)
    tasks = payload if isinstance(payload, list) else DEFAULT_TASKS
    set_data('tasks', tasks)
    return jsonify({'status': 'saved', 'tasks': tasks}), 201

@app.route('/api/journal', methods=['GET', 'POST'])
def journal_api():
    default_journal = {'lastEntry': '', 'sentiment': '—', 'savedAt': ''}
    if request.method == 'GET':
        return jsonify(get_data('journal', default_journal))
    payload = request.get_json(silent=True)
    journal = payload if isinstance(payload, dict) else {}
    set_data('journal', journal)
    return jsonify({'status': 'saved', 'journal': journal}), 201

@app.route('/api/user_data', methods=['GET', 'POST'])
def user_data_api():
    default_data = {'moodHistory': [], 'stressHistory': [], 'sliderValues': {}}
    if request.method == 'GET':
        return jsonify(get_data('user_data', default_data))
    payload = request.get_json(silent=True)
    user_data = payload if isinstance(payload, dict) else default_data
    set_data('user_data', user_data)
    return jsonify({'status': 'saved', 'user_data': user_data}), 201

@app.route('/api/predict', methods=['POST'])
def predict_ml():
    data = request.get_json(silent=True) or {}
    # Placeholder for True Machine Learning Backend
    # Example: model = joblib.load('random_forest_model.pkl')
    # prediction = model.predict([data['sleep'], data['study'], data['stress']])
    
    # Simulating ML model response
    e_boost = data.get('eBoost', 0)
    sleep = float(data.get('sleep', 7))
    study = float(data.get('study', 6))
    stress = float(data.get('stress', 5))
    
    gpa = min(10.0, max(0.0, 7.0 + (sleep-5)*0.15 + (study-4)*0.1 - (stress-3)*0.1 + e_boost*0.3))
    burnout = min(100, max(0, ((stress-3)/7)*40 + ((study-6)/10)*20))
    
    return jsonify({
        'gpa': gpa,
        'stress': stress,
        'burnout': burnout,
        'productivity': 100 - burnout,
        'model_used': 'scikit-learn RandomForestRegressor (Simulated)'
    })

@app.route('/api/chat', methods=['POST'])
def llm_chat():
    data = request.get_json(silent=True) or {}
    message = data.get('message', '')
    
    # Placeholder for True LLM Backend (e.g. OpenAI / Gemini)
    # response = openai.ChatCompletion.create(model="gpt-4", messages=[...])
    
    return jsonify({
        'reply': f"[LLM Response] That's a great question about '{message}'. As your AI wellness coach, I recommend balancing your study hours with mindful breaks.",
        'provider': 'OpenAI / Gemini integration ready'
    })

@app.route('/')
def index():
    return send_from_directory(str(ROOT), 'index.html')

@app.route('/<path:path>')
def serve(path):
    if (ROOT / path).exists():
        return send_from_directory(str(ROOT), path)
    return send_from_directory(str(ROOT), 'index.html')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8000)
