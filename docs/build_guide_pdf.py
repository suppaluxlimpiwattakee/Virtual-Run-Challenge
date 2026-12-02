"""
Builds the Virtual Run Challenge user guide PDF.

    python docs/build_guide_pdf.py
        -> Virtual_Run_Challenge_Guide.pdf  (safe to share with anyone)

    python docs/build_guide_pdf.py --credentials <username> <password>
        -> Virtual_Run_Challenge_Guide_ORGANIZER.pdf  (contains the password)

The credentials are passed on the command line and never stored in this file.
The ORGANIZER copy is git-ignored on purpose: a password committed to a
repository stays in its history forever and is visible to every collaborator.
Edit this script and rerun it. Do not hand-edit the generated PDF.
"""

import os
import sys

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

HERE = os.path.dirname(os.path.abspath(__file__))

# --credentials <username> <password> produces the organizer copy
CREDS = None
if "--credentials" in sys.argv:
    i = sys.argv.index("--credentials")
    try:
        CREDS = (sys.argv[i + 1], sys.argv[i + 2])
    except IndexError:
        sys.exit("usage: build_guide_pdf.py --credentials <username> <password>")

# An unused access code printed in the organizer copy, so the team can walk the
# participant journey themselves before inviting anyone.
TRIAL_CODES = []
if "--trial-codes" in sys.argv:
    j = sys.argv.index("--trial-codes")
    try:
        TRIAL_CODES = [c.strip() for c in sys.argv[j + 1].split(",") if c.strip()]
    except IndexError:
        sys.exit("usage: --trial-codes <CODE1,CODE2,...>")

OUT = os.path.join(
    HERE,
    "Virtual_Run_Challenge_Guide_ORGANIZER.pdf" if CREDS else "Virtual_Run_Challenge_Guide.pdf",
)

BRAND = colors.HexColor("#E85D3D")
ACCENT = colors.HexColor("#2A9D8F")
GOLD = colors.HexColor("#F4A825")
INK = colors.HexColor("#1F2430")
MUTED = colors.HexColor("#6B7280")
PAPER = colors.HexColor("#FEF7F0")

SITE = "https://virtual-run-challenge.vercel.app"

styles = getSampleStyleSheet()
S = {
    "title": ParagraphStyle(
        "title", parent=styles["Title"], fontSize=26, leading=30,
        textColor=BRAND, spaceAfter=4,
    ),
    "subtitle": ParagraphStyle(
        "subtitle", parent=styles["Normal"], fontSize=11.5, leading=16,
        textColor=MUTED, alignment=TA_CENTER, spaceAfter=18,
    ),
    "h1": ParagraphStyle(
        "h1", parent=styles["Heading1"], fontSize=17, leading=21,
        textColor=BRAND, spaceBefore=18, spaceAfter=8,
    ),
    "h2": ParagraphStyle(
        "h2", parent=styles["Heading2"], fontSize=12.5, leading=16,
        textColor=INK, spaceBefore=12, spaceAfter=5,
    ),
    "body": ParagraphStyle(
        "body", parent=styles["Normal"], fontSize=10.3, leading=15.2,
        textColor=INK, spaceAfter=7,
    ),
    "small": ParagraphStyle(
        "small", parent=styles["Normal"], fontSize=9, leading=13,
        textColor=MUTED, spaceAfter=6,
    ),
    "cell": ParagraphStyle("cell", parent=styles["Normal"], fontSize=9.5, leading=13.2),
    "cellb": ParagraphStyle(
        "cellb", parent=styles["Normal"], fontSize=9.5, leading=13.2,
        fontName="Helvetica-Bold",
    ),
    "note": ParagraphStyle(
        "note", parent=styles["Normal"], fontSize=9.6, leading=13.6,
        textColor=INK, leftIndent=9, rightIndent=9, spaceBefore=4, spaceAfter=4,
    ),
}


def P(text, style="body"):
    return Paragraph(text, S[style])


def bullets(items, style="body"):
    return ListFlowable(
        [ListItem(Paragraph(i, S[style]), leftIndent=14) for i in items],
        bulletType="bullet", bulletColor=BRAND, bulletFontSize=7,
        leftIndent=14, spaceAfter=8,
    )


def steps(items):
    return ListFlowable(
        [ListItem(Paragraph(i, S["body"]), leftIndent=16) for i in items],
        bulletType="1", bulletFormat="%s.", bulletFontName="Helvetica-Bold",
        bulletColor=BRAND, leftIndent=16, spaceAfter=8,
    )


def table(rows, widths, header=True):
    data = []
    for r_i, row in enumerate(rows):
        style = "cellb" if (header and r_i == 0) else "cell"
        data.append([Paragraph(str(c), S[style]) for c in row])
    t = Table(data, colWidths=widths, hAlign="LEFT")
    cmds = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("LINEBELOW", (0, 0), (-1, -2), 0.4, colors.HexColor("#E5E0D8")),
    ]
    if header:
        cmds += [
            ("BACKGROUND", (0, 0), (-1, 0), PAPER),
            ("LINEBELOW", (0, 0), (-1, 0), 1, BRAND),
        ]
    t.setStyle(TableStyle(cmds))
    return t


def callout(text, color=GOLD):
    t = Table([[Paragraph(text, S["note"])]], colWidths=[6.5 * inch], hAlign="LEFT")
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.Color(
            color.red, color.green, color.blue, alpha=0.12)),
        ("LINEBEFORE", (0, 0), (0, -1), 3, color),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ("LEFTPADDING", (0, 0), (-1, -1), 11),
        ("RIGHTPADDING", (0, 0), (-1, -1), 11),
    ]))
    return t


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(0.9 * inch, 0.55 * inch, "Virtual Run Challenge user guide")
    canvas.drawRightString(7.6 * inch, 0.55 * inch, f"Page {doc.page}")
    canvas.setStrokeColor(colors.HexColor("#E5E0D8"))
    canvas.setLineWidth(0.5)
    canvas.line(0.9 * inch, 0.72 * inch, 7.6 * inch, 0.72 * inch)
    canvas.restoreState()


def build():
    doc = SimpleDocTemplate(
        OUT, pagesize=LETTER,
        leftMargin=0.9 * inch, rightMargin=0.9 * inch,
        topMargin=0.85 * inch, bottomMargin=0.9 * inch,
        title="Virtual Run Challenge: user guide",
        author="Hypertension Symposium organizing team",
    )
    s = []

    # ---------------- Cover ----------------
    s.append(Spacer(1, 1.1 * inch))
    s.append(Paragraph("Virtual Run Challenge", S["title"]))
    s.append(Paragraph(
        "A guide for participants and for the organizing team<br/>"
        "Hypertension Symposium", S["subtitle"]))
    s.append(HRFlowable(width="40%", thickness=2, color=GOLD, hAlign="CENTER"))
    s.append(Spacer(1, 0.35 * inch))
    s.append(Paragraph(f'<b>Website:</b> <font color="#2A9D8F">{SITE}</font>', S["subtitle"]))
    s.append(Spacer(1, 0.5 * inch))
    s.append(callout(
        "<b>What this is.</b> A two month challenge before the symposium. Participants log "
        "their blood pressure, exercise and weight. They earn points, badges and prize draw "
        "tickets, and the winners are announced live at the event.", ACCENT))
    s.append(Spacer(1, 0.3 * inch))
    if CREDS:
        s.append(callout(
            "<b>Confidential copy.</b> This version contains the organizer password on the "
            "last page. Share it only with people who should be able to see participant "
            "health data, including names, contact details and blood pressure readings.",
            BRAND))
    else:
        s.append(callout(
            "<b>Before you share this guide.</b> The organizer username and password are "
            "deliberately not printed here. Send them separately, and only to people who "
            "should see participant health data."))
    s.append(PageBreak())

    # ---------------- Part 1: participants ----------------
    s.append(Paragraph("Part 1. For participants", S["h1"]))

    s.append(Paragraph("Joining", S["h2"]))
    s.append(callout(
        "<b>You will need an access code.</b> The challenge is included with symposium "
        "registration, and the organizing team issues you a personal code once you have "
        "registered and paid. Have it to hand before you start. Each code can be used once.",
        ACCENT))
    s.append(steps([
        f'Open <b>{SITE}</b> on your phone or computer.',
        "Tap <b>Join with Google</b> and choose your Google account.",
        "Read the participant information sheet and tick the box to agree. There is a second, "
        "optional box about future research. You can join and win prizes either way.",
        "Enter your access code. <b>The organizing team gives you this code once you have "
        "registered and paid for the symposium</b>, normally in your confirmation email. "
        "It works once only. If you cannot find it, ask the organizers.",
        "Fill in your details, including your name, date of birth, height, weight, and your city and state, then tap <b>Join the challenge</b> to finish.",
    ]))
    s.append(callout(
        "<b>If sign-in will not work:</b> open the link in Safari or Chrome rather than inside "
        "LINE, Facebook or another app's built in browser. Google blocks sign-in in those.",
        ACCENT))

    s.append(Paragraph("Logging each day", S["h2"]))
    s.append(P("Tap <b>+ Log</b> and choose one of three tabs."))
    s.append(table([
        ["What", "How", "Worth"],
        ["Blood pressure",
         "Type the numbers, or tap <b>Snap a photo of your monitor</b> and let the app read "
         "them. Always check the values before saving.",
         "2 points for your first reading, plus 1 for a second reading at least 4 hours "
         "later. Up to 3 points a day."],
        ["Exercise",
         "Choose run, walk, cycle or other, then enter distance or duration.",
         "1 point per equivalent km"],
        ["Weight",
         "Enter your weight once a week.",
         "5 points per week"],
    ], [1.25 * inch, 3.3 * inch, 1.65 * inch]))

    s.append(Paragraph("How distances are counted", S["h2"]))
    s.append(P(
        "Running and walking count kilometre for kilometre. Cycling counts at 0.4, because "
        "cycling covers ground faster for the same effort. Anything else counts roughly one "
        "kilometre per ten minutes."))

    s.append(Paragraph("The photo feature and your privacy", S["h2"]))
    s.append(P(
        "The photo of your monitor is used only to read the numbers on the screen. "
        "<b>It is never saved</b>, not by the organizers and not in your account. Only the "
        "numbers you confirm are stored. If you would rather not use it at all, typing the "
        "numbers in by hand earns exactly the same points and prizes."))

    s.append(PageBreak())

    s.append(Paragraph("Earning prize draw tickets", S["h2"]))
    s.append(P(
        "Tickets come from weekly goals rather than from sheer volume, so a steady walker can "
        "collect almost as many as a marathon runner. Your dashboard shows your progress."))
    s.append(table([
        ["Weekly goal", "Tickets"],
        ["Log your blood pressure on 4 or more days", "1"],
        ["Be active on 3 or more days, or cover 10 km in total", "1"],
        ["Record your weight once", "1"],
        ["Achieve all three in the same week", "1 bonus"],
    ], [4.9 * inch, 1.3 * inch]))

    s.append(Paragraph("Streaks and the rest day shield", S["h2"]))
    s.append(P(
        "Logging anything at all on consecutive days builds a streak, and every seventh day "
        "earns a 20 point bonus. <b>One missed day per week is forgiven automatically</b>, so a "
        "single busy day will not wipe out weeks of effort."))

    s.append(Paragraph("Prizes", S["h2"]))
    s.append(bullets([
        "<b>First place, male</b> and <b>first place, female</b>, by total distance",
        "<b>Most consistent</b>, by longest streak",
        "<b>Lucky wheel draw</b> at the symposium, where every ticket is a chance",
        "<b>Everyone</b> who takes part receives a souvenir and CME credit",
    ]))

    s.append(Paragraph("Your data and your choices", S["h2"]))
    s.append(bullets([
        "Leaderboards show only your nickname, points, distance and streak. Never your blood "
        "pressure, weight or real name.",
        "You can download everything held about you at any time from your dashboard.",
        "You can turn reminder emails on or off from your dashboard.",
        "You can ask the organizers to delete your data at any time.",
    ]))
    s.append(callout(
        "<b>High readings.</b> If a reading is 180/120 or above, the app will tell you to rest "
        "and measure again, and to seek urgent care if it stays high or you feel unwell. The "
        "app is not medical monitoring and nobody is watching your readings in real time. "
        "Always follow your own clinician's advice.", BRAND))

    s.append(PageBreak())

    # ---------------- Part 2: organizers ----------------
    s.append(Paragraph("Part 2. For the organizing team", S["h1"]))

    s.append(Paragraph("Two ways to sign in as an organizer", S["h2"]))
    s.append(table([
        ["Method", "How it works", "When to use it"],
        ["<b>Your own Google account</b><br/>(recommended)",
         "Sign in with Google and register as normal, then ask the project owner to grant you "
         "admin access.",
         "Day to day. Each person has their own account, so access to participant health data "
         "can be traced to an individual."],
        ["<b>Shared organizer login</b>",
         "On the sign-in page, click <b>Organizer sign-in</b> underneath the Google button, "
         "then enter the username and password supplied separately.",
         "Quick access, shared devices, or running the draw at the symposium."],
    ], [1.5 * inch, 2.5 * inch, 2.2 * inch]))

    s.append(callout(
        "<b>Please note.</b> The shared login records that <i>the organizer account</i> viewed "
        "participant data, but not <i>which person</i> was using it. Where possible use "
        "individual Google admin accounts, and treat the shared password as you would a key to "
        "a filing cabinet of patient records. It should be changed after the symposium."))

    s.append(Paragraph("Signing in with the shared organizer login", S["h2"]))
    s.append(steps([
        f"Go to <b>{SITE}</b>.",
        "Below the Google button and the privacy note, click the small "
        "<b>Organizer sign-in</b> link.",
        "Enter the username and password you were given, then click <b>Sign in</b>.",
        "You land directly in the admin area. Your session lasts eight hours, after which you "
        "sign in again.",
        "Use <b>Sign out</b> in the top right when you finish, especially on a shared computer.",
    ]))

    s.append(PageBreak())

    s.append(Paragraph("What the admin area can do", S["h2"]))
    s.append(table([
        ["Tab", "What it is for"],
        ["<b>Overview</b>",
         "Headline numbers: participants, active users in the last week, collective distance, "
         "and a chart of logs per day. CSV download links for every table."],
        ["<b>Charts</b>",
         "Cohort level analysis for the symposium presentation. Average blood pressure by week "
         "across everyone, weekly distance, weekly active participants, and breakdowns by "
         "position, gender, age, race, ethnicity and education."],
        ["<b>Participants</b>",
         "The full table of everyone registered, with names and contact details, searchable. "
         "Shows each person's consent status and whether they agreed to research use. Also "
         "flags unusually large single day distances for review."],
        ["<b>Codes</b>",
         "Generate access codes in batches, see which code each participant used, export them "
         "as CSV for a mail merge, and delete unused ones."],
        ["<b>Settings</b>",
         "Challenge start and end dates, the collective route name and target, links to the "
         "promotional video, the how to video and symposium registration, plus scheduled "
         "bonus point events such as a double points weekend."],
        ["<b>Raffle</b>",
         "The lucky wheel for the live draw. Each participant is a slice sized by the tickets "
         "they earned. Spin, reveal the winner with confetti, and they leave the wheel so the "
         "next spin is fresh. You can name a prize for each spin."],
        ["<b>Results</b>",
         "The champions: first place male, first place female and most consistent. Also blood "
         "pressure improvers, the list of raffle winners, and exports."],
    ], [1.15 * inch, 5.05 * inch]))

    s.append(PageBreak())

    s.append(Paragraph("Running the draw at the symposium", S["h2"]))
    s.append(steps([
        "Sign in as an organizer on the computer connected to the projector.",
        "Open <b>Admin</b>, then the <b>Raffle</b> tab.",
        "Optionally type the prize for this spin, for example a smart watch.",
        "Click <b>SPIN THE WHEEL</b>. It spins for about five seconds and then reveals the "
        "winner.",
        "Repeat for each prize. Previous winners are removed automatically.",
    ]))
    s.append(callout(
        "<b>Rehearse first.</b> Try a full spin on the actual projector before the event, and "
        "check the names are readable from the back of the room.", ACCENT))

    s.append(Paragraph("Before the challenge opens", S["h2"]))
    s.append(bullets([
        "Set the real start and end dates in <b>Settings</b>.",
        "Generate one access code per paid registrant in <b>Codes</b>, and include each code in "
        "their confirmation email.",
        "Add the promotional video, the how to video and the symposium registration link.",
        "Clear out the demonstration accounts and any test draws.",
        "Confirm the research consent wording with your IRB before anyone enrols, if the data "
        "may be published.",
        "Do one complete sign up on a phone, from start to finish, using a real access code.",
    ]))

    s.append(Paragraph("Getting help", S["h2"]))
    s.append(P(
        "Technical notes for whoever maintains the site, including how to set up a development "
        "machine and how to grant admin access, are in the <b>HANDOVER.md</b> file in the "
        "project repository."))

    if CREDS:
        username, password = CREDS
        s.append(PageBreak())
        s.append(Paragraph("Organizer credentials", S["h1"]))
        s.append(callout(
            "<b>Confidential.</b> Anyone holding these can see every participant's name, "
            "phone number and blood pressure readings. Do not post them in a group chat or "
            "print them where they can be seen. Change them after the symposium.", BRAND))
        s.append(Spacer(1, 0.18 * inch))
        s.append(table([
            ["Website", SITE],
            ["Where", "Sign-in page, the small <b>Organizer sign-in</b> link below the Google button"],
            ["Username", f"<b>{username}</b>"],
            ["Password", f"<b>{password}</b>"],
            ["Session", "Eight hours, then sign in again. Use <b>Sign out</b> when finished."],
        ], [1.15 * inch, 5.05 * inch], header=False))
        s.append(Spacer(1, 0.18 * inch))
        if TRIAL_CODES:
            s.append(Spacer(1, 0.22 * inch))
            s.append(Paragraph("Try it as a participant first", S["h2"]))
            s.append(P(
                "Before inviting anyone, walk the participant journey yourself. It takes about "
                "a minute and shows you exactly what your team will see. Here are "
                f"{len(TRIAL_CODES)} unused access codes, one per person."))
            code_rows = [[f"<b>{c}</b>" for c in TRIAL_CODES[i:i + 3]]
                         for i in range(0, len(TRIAL_CODES), 3)]
            for r in code_rows:
                while len(r) < 3:
                    r.append("")
            s.append(table(code_rows, [2.07 * inch] * 3, header=False))
            s.append(Spacer(1, 0.12 * inch))
            s.append(table([
                ["How", "Open the website, click <b>Join with Google</b>, agree to the "
                        "information sheet, then enter one of the codes above on the "
                        "registration form."],
                ["Each code works once", "A Google account can also only register once. For a "
                 "second run through, use a different Google account."],
                ["Need more?", "You can create as many codes as you like at any time in "
                 "<b>Admin, then Codes</b>: choose how many, add a label such as the batch "
                 "name, and click <b>Generate</b>. You can also download them as a CSV file "
                 "for a mail merge into your confirmation emails."],
            ], [1.45 * inch, 4.75 * inch], header=False))
            s.append(Spacer(1, 0.14 * inch))

        s.append(P(
            "This login is shared, so the record shows that <i>the organizer account</i> "
            "opened a participant's record but not <i>which person</i> did. For anyone who "
            "will use the admin area regularly, ask for their own Google account to be granted "
            "admin access instead. It gives identical access and keeps individual "
            "accountability."))


    doc.build(s, onFirstPage=footer, onLaterPages=footer)
    print("wrote", OUT)


if __name__ == "__main__":
    build()
