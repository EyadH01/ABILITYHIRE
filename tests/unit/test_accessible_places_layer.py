import json
import shutil
import subprocess
from pathlib import Path

import pytest

LAYER_SCRIPT = Path(__file__).parents[2] / "website" / "static" / "js" / "accessible_places_layer.js"
BROWSER_STUB = """
let language = "en";
let notifyBodyChange = () => {};
function createElement() {
    return {
        style: {}, dataset: {}, attributes: {}, children: [],
        setAttribute(name, value) { this.attributes[name] = value; },
        addEventListener() {},
        append(...nodes) { this.children.push(...nodes); },
        appendChild(node) { this.children.push(node); },
        querySelectorAll() { return []; },
    };
}
globalThis.document = { createElement, body: createElement() };
globalThis.MutationObserver = class {
    constructor(callback) { notifyBodyChange = callback; }
    observe() {}
};
globalThis.google = { maps: { InfoWindow: class {}, ControlPosition: { LEFT_BOTTOM: 0 } } };
const panels = [];
const map = { addListener() {}, controls: [panels] };
const readLabels = () => panels[0].children.map(row =>
    row.children.map(node => (typeof node === "string" ? node : node.textContent || "")).join("").trim());
"""
SWITCH_LANGUAGE = """
addAccessiblePlacesLayer(map, () => language);
const english = readLabels();
language = "ar";
notifyBodyChange();
const arabic = readLabels();
language = "en";
notifyBodyChange();
console.log(JSON.stringify({ english, arabic, englishAgain: readLabels() }));
"""


@pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")
def test_panel_labels_follow_the_page_language():
    script = BROWSER_STUB + LAYER_SCRIPT.read_text(encoding="utf-8") + SWITCH_LANGUAGE
    output = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True).stdout
    labels = json.loads(output)
    assert labels["english"] == [
        "Restaurants", "Hotels", "Shops", "Clinics", "Rehabilitation centers", "Ramps, elevators, toilets",
    ]
    assert labels["arabic"] == [
        "مطاعم", "فنادق", "محلات", "عيادات", "مراكز تأهيل", "منحدرات ومصاعد ودورات مياه",
    ]
    assert labels["englishAgain"] == labels["english"]
