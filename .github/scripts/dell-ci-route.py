"""Select the Dell only from its authenticated, run-specific status."""
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.request

OWNER = "thomasasen"
REPO = "thomasasen/autodarts-xconfig"
CLAIM_SECONDS = 60
HEARTBEAT_SECONDS = 135

def age(timestamp, now):
    try:
        return (now - dt.datetime.fromisoformat(timestamp.replace("Z", "+00:00"))).total_seconds()
    except (AttributeError, ValueError, TypeError):
        return float("inf")

def evaluate(statuses, context, now):
    for status in statuses:
        if status.get("context") != context or (status.get("creator") or {}).get("login") != OWNER:
            continue
        state = status.get("state")
        if state == "success":
            return "local_pass"
        if state == "failure":
            return "local_fail"
        if state == "error":
            return "hosted"
        if state == "pending":
            return "pending" if -5 <= age(status.get("updated_at") or status.get("created_at"), now) <= HEARTBEAT_SECONDS else "hosted"
        return "hosted"
    return "unclaimed"

def select(mode):
    repo=os.environ.get("GITHUB_REPOSITORY")
    ref=os.environ.get("GITHUB_REF")
    event=os.environ.get("GITHUB_EVENT_NAME")
    actor=os.environ.get("GITHUB_ACTOR")
    sha=os.environ.get("GITHUB_SHA","")
    run=os.environ.get("GITHUB_RUN_ID","")
    attempt=os.environ.get("GITHUB_RUN_ATTEMPT","")
    expected = {"playwright":{"push"}, "mutation":{"schedule","workflow_dispatch"}}
    if repo!=REPO or ref!="refs/heads/main" or actor!=OWNER or event not in expected.get(mode,set()) or not re.fullmatch(r"[a-f0-9]{40}",sha) or not run.isdigit() or not attempt.isdigit():
        return "hosted"
    ctx=f"autodarts/dell-ci/{run}/{attempt}"
    endpoint=f"https://api.github.com/repos/{REPO}/commits/{sha}/statuses?per_page=100"
    start=time.monotonic()
    limit=150*60 if mode=="playwright" else 190*60
    claimed=False
    token=os.environ["GH_TOKEN"]
    print(f"Waiting at most {CLAIM_SECONDS}s for Dell claim; context {ctx}", flush=True)
    while True:
        try:
            request=urllib.request.Request(endpoint,headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","User-Agent":"autodarts-ci-route"})
            with urllib.request.urlopen(request,timeout=15) as res:
                statuses=json.load(res)
            result=evaluate(statuses,ctx,dt.datetime.now(dt.timezone.utc))
        except Exception as exc:
            print(f"Status API unavailable ({type(exc).__name__}); using GitHub.", flush=True)
            return "hosted"
        elapsed=time.monotonic()-start
        if result in {"local_pass","local_fail","hosted"}: return result
        if result=="pending":
            if not claimed:
                print("Dell accepted; waiting for heartbeats and final result.",flush=True)
            claimed=True
        elif claimed or elapsed>=CLAIM_SECONDS:
            return "hosted"
        if elapsed>=limit:
            return "hosted"
        time.sleep(10)

def selftest():
    now=dt.datetime.now(dt.timezone.utc)
    ctx="autodarts/dell-ci/12/1"
    def make(state,login=OWNER,context=ctx,seconds=0):
        return {"state":state,"creator":{"login":login},"context":context,"updated_at":(now-dt.timedelta(seconds=seconds)).isoformat()}
    checks=[
        ([], "unclaimed"),([make("success")],"local_pass"),([make("failure")],"local_fail"),
        ([make("error")],"hosted"),([make("pending")],"pending"),([make("pending",seconds=136)],"hosted"),
        ([make("success","attacker")],"unclaimed"),([make("success",context="autodarts/dell-ci/12/2")],"unclaimed"),
        ([make("pending"),make("success")],"pending"),
        ([make("success","attacker"),make("failure")],"local_fail"),
        ([make("pending",seconds=-600)],"hosted")]
    for statuses,want in checks:
        assert evaluate(statuses,ctx,now)==want,(statuses,want)
    print(f"{len(checks)} routing assertions passed")

if __name__=="__main__":
    if sys.argv[1]=="selftest": selftest()
    else:
        result=select(sys.argv[1])
        print(f"CI route: {result}",flush=True)
        with open(os.environ["GITHUB_OUTPUT"],"a",encoding="utf-8") as output: output.write(f"route={result}\n")
