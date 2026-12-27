"""Shared word handling for build.py and related.py. cy.js has the same stem() and STOP list."""
import re
STOP = set("""a an the and or but if of to in on at by for with from as into onto than then so such that this these those there here
is are was were be been being am do does did done have has had having it its it's i me my we us our you your he him his she her they them their
what which who whom whose when where why how all any some no not nor only own same too very can will just should would could may might must
one's oneself someone something about over under again more most other also up down out off like get got make makes made way thing things
s t don't isn't""".split())

def stem(w):
    w = w.lower().replace("’", "'")
    if w.endswith("'s"):
        w = w[:-2]
    cut = False
    if len(w) > 4 and w.endswith("ies"):
        return w[:-3] + "y"
    for suf in ("ing", "ed", "es", "s", "ly"):
        if w.endswith(suf) and len(w) - len(suf) >= 3 and not w.endswith("ss"):
            w = w[: -len(suf)]
            cut = True
            break
    if cut and len(w) > 3 and w[-1] == w[-2] and w[-1] not in "lsfz":
        w = w[:-1]
    if len(w) > 3 and w.endswith("e"):
        w = w[:-1]
    return w

def words(text):
    return [w for w in re.findall(r"[a-z][a-z']*", text.lower().replace("’", "'")) if w not in STOP and len(w) > 1]
