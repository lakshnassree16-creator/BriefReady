from io import BytesIO
from xml.sax.saxutils import escape

from docx import Document
from docx.shared import Pt, RGBColor
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from app.schemas.brief import BriefResponse


def _p(text: str) -> str:
    return escape(text or "").replace("\n", "<br/>")


def generate_pdf(brief: BriefResponse) -> bytes:
    """Render an edited or generated BriefResponse into a formatted PDF document."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.7 * inch,
        rightMargin=0.7 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.7 * inch,
        title=brief.project_title,
    )

    styles = getSampleStyleSheet()
    orange = colors.HexColor("#FF6500")
    near_black = colors.HexColor("#101014")
    muted = colors.HexColor("#5C5652")
    success = colors.HexColor("#2E7D5B")
    warning = colors.HexColor("#B87314")
    danger = colors.HexColor("#B83B35")

    title_style = ParagraphStyle(
        "BriefTitle",
        parent=styles["Heading1"],
        fontSize=20,
        leading=24,
        textColor=near_black,
        spaceAfter=6,
    )
    meta_style = ParagraphStyle(
        "BriefMeta",
        parent=styles["Normal"],
        fontSize=9,
        leading=12,
        textColor=orange,
        spaceAfter=14,
    )
    h2_style = ParagraphStyle(
        "BriefH2",
        parent=styles["Heading2"],
        fontSize=13,
        leading=17,
        textColor=near_black,
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BriefBody",
        parent=styles["Normal"],
        fontSize=10,
        leading=14,
        textColor=near_black,
        spaceAfter=5,
    )
    quote_style = ParagraphStyle(
        "BriefQuote",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13,
        leftIndent=12,
        textColor=muted,
        spaceAfter=6,
    )

    story = [
        Paragraph(_p(brief.project_title), title_style),
        Paragraph(
            _p(f"BriefReady Structured Project Brief  •  Engine: {brief.analysis_mode.upper()} ({brief.model_used or 'N/A'})"),
            meta_style,
        ),
        Paragraph("1. Project Overview", h2_style),
        Paragraph(f"<b>Purpose:</b> {_p(brief.project_purpose)}", body_style),
        Paragraph(f"<b>Summary:</b> {_p(brief.overview)}", body_style),
    ]

    if brief.objectives:
        story.append(Paragraph("<b>Objectives:</b>", body_style))
        for obj in brief.objectives:
            story.append(Paragraph(f"• {_p(obj)}", body_style))

    if brief.target_users:
        story.append(Paragraph(f"<b>Intended Users:</b> {_p(', '.join(brief.target_users))}", body_style))

    story.append(Spacer(1, 6))
    story.append(Paragraph("2. Confirmed Requirements (Evidence-Backed)", h2_style))
    if brief.confirmed_requirements:
        for idx, req in enumerate(brief.confirmed_requirements, start=1):
            story.append(
                Paragraph(
                    f"<b>{idx}. [{_p(req.category)}]</b> {_p(req.description)} "
                    f"<font color='#{success.hexval()[2:]}'>(Confirmed)</font>",
                    body_style,
                )
            )
            story.append(Paragraph(f"<i>Source quote: \"{_p(req.source_quote)}\"</i>", quote_style))
    else:
        story.append(Paragraph("No explicitly confirmed requirements extracted.", body_style))

    story.append(Paragraph("3. Unclear Wording", h2_style))
    if brief.unclear_wording:
        for item in brief.unclear_wording:
            story.append(
                Paragraph(
                    f"<font color='#{warning.hexval()[2:]}'><b>\"{_p(item.original_quote)}\"</b></font> — {_p(item.reason)}",
                    body_style,
                )
            )
            story.append(Paragraph(f"Clarification needed: {_p(item.clarification_needed)}", quote_style))
    else:
        story.append(Paragraph("No ambiguous phrases flagged.", body_style))

    story.append(Paragraph("4. Missing Decisions", h2_style))
    if brief.missing_decisions:
        for item in brief.missing_decisions:
            story.append(
                Paragraph(
                    f"<b>[{_p(item.priority.upper())}]</b> {_p(item.decision)} — {_p(item.reason)}",
                    body_style,
                )
            )
    else:
        story.append(Paragraph("No missing decisions recorded.", body_style))

    story.append(Paragraph("5. Deliverables Checklist", h2_style))
    if brief.deliverables:
        for item in brief.deliverables:
            mark = "[x]" if item.completed else "[ ]"
            story.append(Paragraph(f"{mark} <b>[{_p(item.category)}]</b> {_p(item.title)}", body_style))
    else:
        story.append(Paragraph("No deliverables listed.", body_style))

    story.append(Paragraph("6. Client Clarification Questions", h2_style))
    if brief.clarification_questions:
        for idx, q in enumerate(brief.clarification_questions, start=1):
            story.append(
                Paragraph(
                    f"{idx}. <b>[{_p(q.priority.upper())} • {_p(q.focus_area)}]</b> {_p(q.question)}",
                    body_style,
                )
            )
    else:
        story.append(Paragraph("No clarification questions added.", body_style))

    story.append(Paragraph("7. Potential Conflicts", h2_style))
    if brief.potential_conflicts:
        for conf in brief.potential_conflicts:
            story.append(
                Paragraph(
                    f"<font color='#{danger.hexval()[2:]}'><b>Conflict:</b></font> {_p(conf.summary)}",
                    body_style,
                )
            )
            story.append(Paragraph(f"<i>Quote A: \"{_p(conf.quote_a)}\"</i>", quote_style))
            story.append(Paragraph(f"<i>Quote B: \"{_p(conf.quote_b)}\"</i>", quote_style))
            if conf.impact:
                story.append(Paragraph(f"Impact: {_p(conf.impact)}", quote_style))
    else:
        story.append(Paragraph("No conflicts detected in the supplied request.", body_style))

    story.append(Paragraph("8. Original Request", h2_style))
    story.append(Paragraph(_p(brief.original_request), quote_style))

    if brief.custom_notes.strip():
        story.append(Paragraph("9. Team Notes", h2_style))
        story.append(Paragraph(_p(brief.custom_notes), body_style))

    doc.build(story)
    return buffer.getvalue()


def generate_docx(brief: BriefResponse) -> bytes:
    """Render an edited or generated BriefResponse into an editable DOCX Word document."""
    doc = Document()

    title = doc.add_heading(brief.project_title, level=0)
    if title.runs:
        title.runs[0].font.color.rgb = RGBColor(0x10, 0x10, 0x14)

    meta = doc.add_paragraph(
        f"BriefReady Structured Project Brief  |  Engine: {brief.analysis_mode.upper()} ({brief.model_used or 'N/A'})"
    )
    if meta.runs:
        meta.runs[0].font.size = Pt(9.5)
        meta.runs[0].font.color.rgb = RGBColor(0xFF, 0x65, 0x00)

    doc.add_heading("1. Project Overview", level=1)
    p_purpose = doc.add_paragraph()
    p_purpose.add_run("Project Purpose: ").bold = True
    p_purpose.add_run(brief.project_purpose)

    p_summary = doc.add_paragraph()
    p_summary.add_run("Summary: ").bold = True
    p_summary.add_run(brief.overview)

    if brief.objectives:
        doc.add_paragraph("Objectives:").runs[0].bold = True
        for obj in brief.objectives:
            doc.add_paragraph(obj, style="List Bullet")

    if brief.target_users:
        p_users = doc.add_paragraph()
        p_users.add_run("Intended Users: ").bold = True
        p_users.add_run(", ".join(brief.target_users))

    doc.add_heading("2. Confirmed Requirements (Evidence-Backed)", level=1)
    if brief.confirmed_requirements:
        for req in brief.confirmed_requirements:
            p = doc.add_paragraph(style="List Bullet")
            p.add_run(f"[{req.category}] ").bold = True
            p.add_run(req.description)
            q = doc.add_paragraph(f'Supporting quote: "{req.source_quote}"')
            if q.runs:
                q.runs[0].italic = True
    else:
        doc.add_paragraph("No explicitly confirmed requirements extracted.")

    doc.add_heading("3. Unclear Wording", level=1)
    if brief.unclear_wording:
        for item in brief.unclear_wording:
            p = doc.add_paragraph(style="List Bullet")
            p.add_run(f'"{item.original_quote}" — ').bold = True
            p.add_run(f"{item.reason} (Clarification: {item.clarification_needed})")
    else:
        doc.add_paragraph("No ambiguous phrases flagged.")

    doc.add_heading("4. Missing Decisions", level=1)
    if brief.missing_decisions:
        for item in brief.missing_decisions:
            p = doc.add_paragraph(style="List Bullet")
            p.add_run(f"[{item.priority.upper()}] {item.decision}: ").bold = True
            p.add_run(item.reason)
    else:
        doc.add_paragraph("No missing decisions recorded.")

    doc.add_heading("5. Deliverables Checklist", level=1)
    if brief.deliverables:
        for item in brief.deliverables:
            mark = "[x]" if item.completed else "[ ]"
            doc.add_paragraph(f"{mark} [{item.category}] {item.title}")
    else:
        doc.add_paragraph("No deliverables listed.")

    doc.add_heading("6. Client Clarification Questions", level=1)
    if brief.clarification_questions:
        for q in brief.clarification_questions:
            p = doc.add_paragraph(style="List Number")
            p.add_run(f"[{q.priority.upper()} | {q.focus_area}] ").bold = True
            p.add_run(q.question)
    else:
        doc.add_paragraph("No clarification questions added.")

    doc.add_heading("7. Potential Conflicts", level=1)
    if brief.potential_conflicts:
        for conf in brief.potential_conflicts:
            p = doc.add_paragraph()
            p.add_run("Conflict: ").bold = True
            p.add_run(conf.summary)
            doc.add_paragraph(f'Quote A: "{conf.quote_a}"')
            doc.add_paragraph(f'Quote B: "{conf.quote_b}"')
            if conf.impact:
                doc.add_paragraph(f"Impact: {conf.impact}")
    else:
        doc.add_paragraph("No conflicts detected in the supplied request.")

    doc.add_heading("8. Original Request", level=1)
    doc.add_paragraph(brief.original_request)

    if brief.custom_notes.strip():
        doc.add_heading("9. Team Notes", level=1)
        doc.add_paragraph(brief.custom_notes)

    buffer = BytesIO()
    doc.save(buffer)
    return buffer.getvalue()
