from flask import Flask

app = Flask(__name__)

# temp_data
users = {'vinny': 'admin', 'marco': 'user'}


app.route("/")
def index():
    return 0

app.route("/user/<username>")
def getUserProfile(username):
    if username and users[username]:
        