from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

taxi_requests = []

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/driver")
def driver_page():
    return render_template("index.html")

@app.route("/test")
def test():
    return jsonify({
        "success": True,
        "message": "Flask server is running on laptop"
    })

@app.route("/taxi/request", methods=["POST"])
def create_taxi_request():
    data = request.get_json()

    new_request = {
        "id": len(taxi_requests) + 1,
        "origin": data.get("origin", "집"),
        "destination": data.get("destination", "병원"),
        "estimated_time": data.get("estimated_time", "15분"),
        "request_note": data.get("request_note", "천천히 이동 부탁드립니다."),
        "status": "REQUESTED"
    }

    taxi_requests.append(new_request)

    return jsonify({
        "success": True,
        "message": "택시 호출이 생성되었습니다.",
        "taxi_request": new_request
    })

@app.route("/taxi/requests", methods=["GET"])
def get_taxi_requests():
    return jsonify({
        "success": True,
        "taxi_requests": taxi_requests
    })

@app.route("/taxi/respond/<int:request_id>", methods=["POST"])
def respond_taxi_request(request_id):
    data = request.get_json()
    action = data.get("action")

    for taxi in taxi_requests:
        if taxi["id"] == request_id:
            taxi["status"] = action
            return jsonify({
                "success": True,
                "message": "상태가 변경되었습니다.",
                "taxi_request": taxi
            })

    return jsonify({
        "success": False,
        "message": "해당 호출을 찾을 수 없습니다."
    }), 404

@app.route("/taxi/status/<int:request_id>", methods=["GET"])
def taxi_status(request_id):
    for taxi in taxi_requests:
        if taxi["id"] == request_id:
            return jsonify({
                "success": True,
                "taxi_request": taxi
            })

    return jsonify({
        "success": False,
        "message": "해당 호출을 찾을 수 없습니다."
    }), 404

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)