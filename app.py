from flask import Flask, render_template, session, jsonify, request

app = Flask(__name__)
app.secret_key = "wolf-goat-cabbage-puzzle-secret"

ITEMS = ["wolf", "goat", "cabbage"]

ITEM_EMOJI = {
    "wolf": "🐺",
    "goat": "🐐",
    "cabbage": "🥬",
    "farmer": "🧑‍🌾",
}


def initial_state():
    return {
        "left": ["wolf", "goat", "cabbage"],
        "right": [],
        "farmer_side": "left",
        "moves": 0,
        "status": "playing",  # "playing" | "won"
    }


def is_safe(items: list) -> bool:
    """Return True if a bank (without the farmer) has no dangerous combinations."""
    s = set(items)
    if "wolf" in s and "goat" in s:
        return False
    if "goat" in s and "cabbage" in s:
        return False
    return True


@app.route("/")
def index():
    if "game" not in session:
        session["game"] = initial_state()
    return render_template("index.html")


@app.route("/api/state")
def get_state():
    if "game" not in session:
        session["game"] = initial_state()
    return jsonify(session["game"])


@app.route("/api/cross", methods=["POST"])
def cross():
    if "game" not in session:
        session["game"] = initial_state()

    state = {
        **session["game"],
        "left": list(session["game"]["left"]),
        "right": list(session["game"]["right"]),
    }

    if state["status"] != "playing":
        return jsonify({"error": "Game is over. Reset to play again.", "state": state})

    data = request.get_json(silent=True) or {}
    cargo = data.get("cargo")  # item name or None (go alone)

    farmer_side = state["farmer_side"]
    other_side = "right" if farmer_side == "left" else "left"

    # Validate the chosen cargo
    if cargo is not None:
        if cargo not in ITEMS:
            return jsonify({"error": "Invalid item.", "state": state})
        if cargo not in state[farmer_side]:
            return jsonify(
                {"error": f"The {cargo} is not on this bank.", "state": state}
            )

    # Build the bank lists after the crossing
    new_left = list(state["left"])
    new_right = list(state["right"])

    src = new_left if farmer_side == "left" else new_right
    dst = new_right if farmer_side == "left" else new_left

    if cargo:
        src.remove(cargo)
        dst.append(cargo)

    # The bank the farmer LEAVES must be safe while he's gone
    if not is_safe(src):
        return jsonify(
            {
                "error": "You can't leave the wolf with the goat, or the goat with the cabbage!",
                "state": state,
            }
        )

    state["left"] = new_left
    state["right"] = new_right
    state["farmer_side"] = other_side
    state["moves"] += 1

    # Win condition: all items reached the right bank
    if set(state["right"]) == set(ITEMS):
        state["status"] = "won"

    session["game"] = state
    session.modified = True
    return jsonify({"state": state})


@app.route("/api/reset", methods=["POST"])
def reset():
    session["game"] = initial_state()
    session.modified = True
    return jsonify({"state": session["game"]})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
