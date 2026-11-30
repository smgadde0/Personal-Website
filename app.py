from datetime import date

from flask import Flask, redirect, render_template, request

THEME = "christmas"   # "winter" | "stpatricks" | "ugadi" | "halloween" | "christmas" | "auto"
OFF_SEASON_THEME = "christmas" 

# scene = the art on the home page, sky = the background effect(s)
THEMES = {
    "christmas":  {"scene": "tree.js",       "sky": "snow.js"},
    "winter":     {"scene": "snowman.js",    "sky": "snow.js"},
    "stpatricks": {"scene": "leprechaun.js", "sky": []},
    "ugadi":      {"scene": "ugadi.js",      "sky": ["birds.js", "leaves.js"]},
    "halloween":  {"scene": "willow.js",     "sky": "night.js"},
}
# "auto": month -> theme (May-Sep use OFF_SEASON_THEME)
SEASONS = {1: "winter", 2: "winter", 3: "stpatricks", 4: "ugadi",
           10: "halloween", 11: "christmas", 12: "christmas"}

app = Flask(__name__)


def current_theme():
    preview = request.args.get("theme")
    if preview in THEMES:
        return preview
    if THEME in THEMES:
        return THEME
    # "auto"
    return SEASONS.get(date.today().month, OFF_SEASON_THEME)


@app.context_processor
def inject_theme():
    theme = current_theme()
    files = dict(THEMES[theme])
    if isinstance(files["sky"], str):
        files["sky"] = [files["sky"]]
    return {"theme": theme, "theme_files": files}


@app.route("/")
def home():
    return render_template("home.html")


# The site is a single page now. Old links still work and jump to the right section.
@app.route("/education")
@app.route("/research")
@app.route("/contact")
def old_pages():
    return redirect("/#" + request.path.strip("/"), code=301)


if __name__ == "__main__":
    app.run(debug=True)
