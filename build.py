# Inline src/sim.js into src/ui.html -> index.html
from pathlib import Path
root = Path(__file__).parent
sim = (root/'src/sim.js').read_text().replace("if(typeof module!=='undefined')module.exports={MODES,WALK,World,Trainer,Brain,NODES,LINKS,ROADS,ZEBRAS,mulberry};", "")
(root/'index.html').write_text((root/'src/ui.html').read_text().replace('/*SIM*/', sim))
