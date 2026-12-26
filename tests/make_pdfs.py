"""Builds synthetic statement PDFs in several real-world layouts, for testing the PDF reader.
All names, numbers and transactions are made up."""
import os, sys, json
from reportlab.lib.pagesizes import letter, A4
from reportlab.pdfgen import canvas

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'fixtures')
os.makedirs(OUT, exist_ok=True)
expected = {}

def money(v, sep=','):
    s = f"{abs(v):,.2f}"
    return s

def us_style():
    """MM/DD dates, one signed Amount column, running Balance column."""
    name = 'us_checking.pdf'
    c = canvas.Canvas(os.path.join(OUT, name), pagesize=letter)
    rows = [("12/28", "ACH DEPOSIT ACME PAYROLL", 2150.00), ("12/29", "CARD PURCHASE GROCERY MART #442", -84.17),
            ("12/30", "ONLINE TRANSFER TO SAVINGS", -500.00), ("01/02", "CHECK 1042", -1200.00),
            ("01/03", "CARD PURCHASE COFFEE HOUSE", -4.75), ("01/05", "ATM WITHDRAWAL 5TH AVE", -60.00),
            ("01/08", "INTEREST PAYMENT", 0.42), ("01/09", "ELECTRIC CO AUTOPAY", -131.20),
            ("01/12", "ZELLE FROM J SMITH", 75.00), ("01/15", "CARD PURCHASE HARDWARE STORE", -212.99)]
    for i in range(40):
        rows.append((f"01/{16 + i % 10:02d}", f"CARD PURCHASE SHOP {i}", -(10 + i * 1.11)))
    bal = 3000.00
    def header(y):
        c.setFont("Helvetica-Bold", 9)
        c.drawString(50, y, "Date"); c.drawString(100, y, "Description"); c.drawRightString(470, y, "Amount"); c.drawRightString(560, y, "Balance")
    c.setFont("Helvetica-Bold", 14); c.drawString(50, 740, "First Example Bank")
    c.setFont("Helvetica", 9); c.drawString(50, 722, "Statement period: December 28, 2025 through January 27, 2026")
    c.drawString(50, 708, "Account number: 000123456789"); c.drawString(50, 690, "Beginning balance on December 28"); c.drawRightString(560, 690, "$3,000.00")
    y = 660; header(y); y -= 16
    exp = []
    for d, desc, amt in rows:
        if y < 60:
            c.setFont("Helvetica", 8); c.drawString(50, 30, "Page 1 of 2   Member FDIC"); c.showPage(); y = 740; header(y); y -= 16
        bal = round(bal + amt, 2)
        c.setFont("Helvetica", 9)
        c.drawString(50, y, d); c.drawString(100, y, desc)
        c.drawRightString(470, y, ("-" if amt < 0 else "") + money(amt)); c.drawRightString(560, y, money(bal))
        yr = 2025 if d.startswith("12") else 2026
        exp.append([f"{yr}-{d[:2]}-{d[3:]}", desc, round(amt, 2)])
        y -= 13
    c.setFont("Helvetica-Bold", 9); c.drawString(100, y - 6, "Ending balance"); c.drawRightString(560, y - 6, money(bal))
    c.save(); expected[name] = exp

def uk_style():
    """'05 Jan 2026' dates, Paid out / Paid in / Balance columns, balance brought forward row."""
    name = 'uk_current.pdf'
    c = canvas.Canvas(os.path.join(OUT, name), pagesize=A4)
    rows = [("02 Jan 2026", "DD THAMES WATER", -38.50), ("03 Jan 2026", "CARD PAYMENT TO TESCO STORES 3344", -62.18),
            ("05 Jan 2026", "FASTER PAYMENT FROM A JONES REF RENT", 650.00), ("06 Jan 2026", "DD COUNCIL TAX", -142.00),
            ("09 Jan 2026", "CARD PAYMENT TO TFL TRAVEL CH", -7.70), ("12 Jan 2026", "SALARY NORTHWIND LTD", 2480.33),
            ("14 Jan 2026", "STANDING ORDER TO SAVINGS", -300.00), ("19 Jan 2026", "CASH WITHDRAWAL HIGH ST", -50.00)]
    c.setFont("Helvetica-Bold", 13); c.drawString(40, 800, "Example Building Society")
    c.setFont("Helvetica", 9); c.drawString(40, 784, "Sort code 00-11-22   Account 12345678   Statement date 31 January 2026")
    y = 750; c.setFont("Helvetica-Bold", 9)
    c.drawString(40, y, "Date"); c.drawString(110, y, "Details"); c.drawRightString(400, y, "Paid out"); c.drawRightString(470, y, "Paid in"); c.drawRightString(550, y, "Balance")
    y -= 16; c.setFont("Helvetica", 9)
    bal = 1204.56
    c.drawString(40, y, "01 Jan 2026"); c.drawString(110, y, "BALANCE BROUGHT FORWARD"); c.drawRightString(550, y, money(bal)); y -= 14
    exp = []
    for d, desc, amt in rows:
        bal = round(bal + amt, 2)
        c.drawString(40, y, d); c.drawString(110, y, desc)
        c.drawRightString(400 if amt < 0 else 470, y, money(amt)); c.drawRightString(550, y, money(bal))
        dd, mon, yy = d.split(); exp.append([f"{yy}-01-{dd}", desc, amt]); y -= 14
    c.drawString(110, y, "BALANCE CARRIED FORWARD"); c.drawRightString(550, y, money(bal))
    c.save(); expected[name] = exp

def section_style():
    """Separate 'Deposits' and 'Withdrawals' sections, unsigned amounts, no balance column."""
    name = 'us_sections.pdf'
    c = canvas.Canvas(os.path.join(OUT, name), pagesize=letter)
    c.setFont("Helvetica-Bold", 13); c.drawString(50, 740, "Example National Bank")
    c.setFont("Helvetica", 9); c.drawString(50, 724, "November 1, 2026 through November 30, 2026")
    y = 690; exp = []
    def block(title, rows, sign):
        nonlocal y
        c.setFont("Helvetica-Bold", 11); c.drawString(50, y, title); y -= 16
        c.setFont("Helvetica-Bold", 9); c.drawString(50, y, "DATE"); c.drawString(110, y, "DESCRIPTION"); c.drawRightString(560, y, "AMOUNT"); y -= 14
        c.setFont("Helvetica", 9); tot = 0
        for d, desc, amt in rows:
            c.drawString(50, y, d); c.drawString(110, y, desc); c.drawRightString(560, y, "$" + money(amt) if rows.index((d, desc, amt)) == 0 else money(amt))
            exp.append([f"2026-{d[:2]}-{d[3:]}", desc, sign * amt]); tot += amt; y -= 13
        c.setFont("Helvetica-Bold", 9); c.drawString(50, y, "Total " + title); c.drawRightString(560, y, "$" + money(tot)); y -= 26
    block("DEPOSITS AND ADDITIONS", [("11/03", "Payroll Deposit Contoso Inc", 1840.22), ("11/17", "Payroll Deposit Contoso Inc", 1840.22), ("11/21", "Mobile Check Deposit", 250.00)], 1)
    block("ELECTRONIC WITHDRAWALS", [("11/04", "Rent Payment Oak Street Apts", 1450.00), ("11/09", "Card Purchase 11/08 Fuel Station", 44.10), ("11/15", "Insurance Premium Autopay", 118.75), ("11/28", "Monthly Service Fee", 12.00)], -1)
    c.save(); expected[name] = exp

def india_style():
    """dd/mm/yyyy dates, Withdrawal / Deposit / Closing Balance columns, wrapped narration lines."""
    name = 'in_savings.pdf'
    c = canvas.Canvas(os.path.join(OUT, name), pagesize=A4)
    c.setFont("Helvetica-Bold", 12); c.drawString(30, 805, "Example Bank Ltd - Statement of Account")
    c.setFont("Helvetica", 8); c.drawString(30, 790, "From : 01/04/2026  To : 30/04/2026   A/C No : 50100123456789")
    y = 765; c.setFont("Helvetica-Bold", 8)
    c.drawString(30, y, "Date"); c.drawString(85, y, "Narration"); c.drawString(300, y, "Chq./Ref.No."); c.drawRightString(440, y, "Withdrawal Amt."); c.drawRightString(505, y, "Deposit Amt."); c.drawRightString(570, y, "Closing Balance")
    y -= 14; c.setFont("Helvetica", 8)
    rows = [("13/04/2026", ["UPI-RAVI KUMAR-RAVI@OKBANK", "-PAYMENT FOR GROCERIES"], "0000412345678901", -1250.00),
            ("14/04/2026", ["NEFT CR-ABCD0001234-TECHSOFT PVT LTD", "-SALARY APR"], "N104261234567", 85000.00),
            ("15/04/2026", ["ACH D- LIC OF INDIA-1234567"], "0000000004123", -4321.50),
            ("18/04/2026", ["ATW-4321XXXXXXXX9876-S1ABCD12-MUMBAI"], "0000000009876", -10000.00),
            ("22/04/2026", ["IMPS-610412345678-ANITA SHARMA", "-HDFC-XXXXXXXX1234-RENT"], "610412345678", -23500.00),
            ("30/04/2026", ["INTEREST PAID TILL 30-APR-2026"], "", 412.00)]
    bal = 152340.75; exp = []
    for d, narr, ref, amt in rows:
        bal = round(bal + amt, 2)
        c.drawString(30, y, d); c.drawString(85, y, narr[0]); c.drawString(300, y, ref)
        c.drawRightString(440 if amt < 0 else 505, y, money(amt)); c.drawRightString(570, y, money(bal))
        for extra in narr[1:]:
            y -= 10; c.drawString(85, y, extra)
        dd, mm, yy = d.split('/'); exp.append([f"{yy}-{mm}-{dd}", narr[0], amt]); y -= 14
    c.save(); expected[name] = exp

def card_style():
    """Credit card: transaction date + posting date, charges positive, payments with trailing minus / CR."""
    name = 'credit_card.pdf'
    c = canvas.Canvas(os.path.join(OUT, name), pagesize=letter)
    c.setFont("Helvetica-Bold", 13); c.drawString(50, 740, "Example Rewards Card")
    c.setFont("Helvetica", 9); c.drawString(50, 724, "Closing date 09/14/2026   Previous balance $412.90")
    y = 690; c.setFont("Helvetica-Bold", 9)
    c.drawString(50, y, "Trans Date"); c.drawString(115, y, "Post Date"); c.drawString(180, y, "Description"); c.drawRightString(560, y, "Amount"); y -= 15
    c.setFont("Helvetica", 9)
    rows = [("08/16", "08/17", "STREAMING SERVICE 800-555-0100 CA", "15.99", 15.99), ("08/18", "08/19", "PAYMENT THANK YOU", "412.90-", -412.90),
            ("08/22", "08/23", "AIRLINE TICKET 0012345678901", "389.40", 389.40), ("08/29", "08/30", "RESTAURANT 24 NEW YORK NY", "86.25", 86.25),
            ("09/02", "09/03", "REFUND ONLINE STORE", "24.00 CR", -24.00), ("09/10", "09/11", "PHARMACY #1182", "1,032.18", 1032.18)]
    exp = []
    for td, pd, desc, shown, amt in rows:
        c.drawString(50, y, td); c.drawString(115, y, pd); c.drawString(180, y, desc); c.drawRightString(560, y, shown)
        exp.append([f"2026-{td[:2]}-{td[3:]}", desc, amt]); y -= 13
    c.save(); expected[name] = exp

us_style(); uk_style(); section_style(); india_style(); card_style()
json.dump(expected, open(os.path.join(OUT, 'expected.json'), 'w'), indent=1)
print('wrote', sorted(expected))
