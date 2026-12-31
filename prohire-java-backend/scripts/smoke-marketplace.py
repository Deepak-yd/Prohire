#!/usr/bin/env python3
"""Integration regression; run exclusively against a fresh isolated local database."""
import os,json,urllib.request,urllib.error,urllib.parse,time
base=os.environ.get("PROHIRE_SMOKE_URL","http://127.0.0.1:8083/api")
assert urllib.parse.urlparse(base).hostname in ("127.0.0.1","localhost")
pw=os.environ["PROHIRE_TEST_PASSWORD"]
def api(path,body=None,token=None,method=None,expect=(200,201)):
 h={"Content-Type":"application/json"}
 if token:h["Authorization"]="Bearer "+token
 r=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=h,method=method)
 try:
  with urllib.request.urlopen(r,timeout=25) as resp:status,raw=resp.status,resp.read()
 except urllib.error.HTTPError as e:status,raw=e.code,e.read()
 assert status in expect,(path,status,raw[:600])
 return json.loads(raw) if raw else None
def register(name,role):
 d=api("/auth/register",dict(email=name+"@marketplace.example.invalid",password=pw,fullName=name,role=role))
 assert "password" not in d["user"]
 return d["user"],d["token"]
for i in range(20):
 try:
  if api("/health")["status"]=="UP":break
 except (urllib.error.URLError,AssertionError):time.sleep(2)
else:raise SystemExit("Server not ready")
admin=api("/auth/login",dict(email=os.environ["PROHIRE_ADMIN_EMAIL"],password=os.environ["PROHIRE_ADMIN_PASSWORD"]))["token"]
api("/auth/register",dict(email="bad@marketplace.example.invalid",password=pw,fullName="Bad",role="ADMIN"),expect=(400,))
c,ct=register("client","USER");f,ft=register("freelancer","PROFESSIONAL");f2,f2t=register("other-freelancer","PROFESSIONAL");other,ot=register("other-client","USER")
api("/users",token=ct,expect=(403,))
api("/auth/me",expect=(401,))
cat=api("/categories")[0]["id"]
pro=api("/professionals/me",token=ft)
pid=pro["id"]
api(f"/professionals/{pid}",dict(title="Full stack developer",rateValue=100,skills=["React","Spring Boot"],category={"id":cat}),ft,method="PUT")
api(f"/professionals/{pid}",dict(title="Hijack"),ot,method="PUT",expect=(403,))
s=api(f"/professionals/{pid}/services",dict(name="React app",description="Working app",duration="1 week",price=300),ft)
sid=s["id"]
d=api(f"/professionals/{pid}")
assert d["user"]["fullName"]=="freelancer" and "email" not in d["user"] and "password" not in d["user"]
assert api(f"/professionals/{pid}/services")[0]["price"]==300
job_payload=dict(title="Build app",description="Description of app",location="Remote",type="FIXED_PRICE",budget=600,category="Web Development",skills=["React"])
job=api("/jobs",job_payload,ct);jid=job["id"]
api("/jobs",job_payload,ft,expect=(403,))
api(f"/jobs/{jid}",dict(title="Hijack"),ot,method="PUT",expect=(403,))
assert api("/jobs")[0]["poster"]["name"]=="client" and "email" not in api("/jobs")[0]["poster"]
proposal=api("/hires",dict(jobId=jid,amountValue=550,notes="Complete the app"),ft);hid=proposal["id"]
second=api("/hires",dict(jobId=jid,amountValue=575,notes="Second proposal"),f2t)
api("/hires",dict(jobId=jid,amountValue=500,notes="Duplicate"),ft,expect=(409,))
api(f"/hires/{hid}",dict(status="ONGOING"),ft,method="PUT",expect=(403,))
api(f"/hires/{hid}",dict(status="ONGOING"),ot,method="PUT",expect=(403,))
assert not api("/hires",token=ot)
assert api(f"/hires/{hid}",dict(status="ONGOING"),ct,method="PUT")["status"]=="ONGOING"
assert api("/hires",token=f2t)[0]["status"]=="CANCELLED"
assert not api("/jobs")
assert api("/jobs",token=ct)[0]["status"]=="ASSIGNED"
milestone=api(f"/hires/{hid}/milestones",dict(title="Prototype",description="Working React prototype"),ct)
mid=milestone["id"]
api(f"/hires/{hid}/milestones",dict(title="Unauthorized",description="No"),ft,expect=(403,))
api(f"/hires/{hid}",dict(status="SUBMITTED",deliveryNotes="Working code"),ft,method="PUT",expect=(409,))
assert api(f"/hires/{hid}/milestones/{mid}",dict(status="SUBMITTED",deliveryNotes="Prototype ready"),ft,method="PUT")["status"]=="SUBMITTED"
assert api(f"/hires/{hid}/milestones/{mid}",dict(status="PENDING",reviewNotes="Correct UI"),ct,method="PUT")["status"]=="PENDING"
api(f"/hires/{hid}/milestones/{mid}",dict(status="SUBMITTED",deliveryNotes="Revised"),ft,method="PUT")
assert api(f"/hires/{hid}/milestones/{mid}",dict(status="APPROVED"),ct,method="PUT")["status"]=="APPROVED"
api(f"/hires/{hid}",dict(status="COMPLETED"),ct,method="PUT",expect=(409,))
assert api(f"/hires/{hid}",dict(status="SUBMITTED",deliveryNotes="App ready"),ft,method="PUT")["status"]=="SUBMITTED"
api(f"/hires/{hid}",dict(status="COMPLETED"),ft,method="PUT",expect=(403,))
assert api(f"/hires/{hid}",dict(status="COMPLETED"),ct,method="PUT")["status"]=="COMPLETED"
api(f"/hires/{hid}/review",dict(rating=5,comment="Good delivery"),ft,expect=(403,))
api(f"/hires/{hid}/review",dict(rating=5,comment="Good delivery"),ct)
api(f"/hires/{hid}/review",dict(rating=4,comment="Again"),ct,expect=(409,))
assert api(f"/professionals/{pid}/reviews")[0]["rating"]==5
assert api(f"/professionals/{pid}")["rating"]==5
offer=api("/hires",dict(professionalId=pid,serviceId=sid,amountValue=1,notes="Build service"),ct)
assert offer["amountValue"]==300 and offer["kind"]=="OFFER"
api(f"/hires/{offer['id']}",dict(status="ONGOING"),ct,method="PUT",expect=(403,))
assert api(f"/hires/{offer['id']}",dict(status="ONGOING"),ft,method="PUT")["status"]=="ONGOING"
api(f"/hires/{offer['id']}",dict(progress=45),ft,method="PUT")
assert api("/hires",token=ct)[0]["progress"]==45
message=api("/messages",dict(receiverId=f["id"],content="Private project message"),ct)
assert api(f"/messages/{c['id']}",token=ft)[0]["isRead"] is True
assert not api(f"/messages/{f['id']}",token=ot)
conn=api("/connections",dict(email=f["email"]),ct)
api(f"/connections/{conn['id']}/accept",token=ot,method="PUT",expect=(403,))
api(f"/connections/{conn['id']}/accept",token=ft,method="PUT")
assert api("/connections/friends",token=ct)[0]["id"]==f["id"]
withdraw=api("/connections",dict(email=f2["email"]),ct)
api(f"/connections/{withdraw['id']}/withdraw",token=f2t,method="PUT",expect=(403,))
assert api(f"/connections/{withdraw['id']}/withdraw",token=ct,method="PUT")["status"]=="REJECTED"
ticket=api("/support",dict(subject="Help",message="Support question"),ct)
assert not api("/support",token=ot)
api(f"/support/{ticket['id']}",dict(status="RESOLVED",response="Resolved"),ot,method="PUT",expect=(403,))
api(f"/support/{ticket['id']}",dict(status="RESOLVED",response="Resolved"),admin,method="PUT")
assert api("/support",token=ct)[0]["status"]=="RESOLVED"
assert api("/dashboard/metrics",token=admin)["totalContractValue"]==550
assert api(f"/users/{f['id']}",dict(status="Inactive"),admin,method="PUT")["status"]=="Inactive"
api("/auth/me",token=ft,expect=(401,))
assert all(p["id"]!=pid for p in api("/professionals"))
print("PASS: role boundaries, anonymous DTO privacy, freelancer profile/service, project/proposals/competing acceptance, milestone revision/approval, final delivery/review, fixed-price offer, messages, connection ownership, support, actual admin metrics, deactivation.")
