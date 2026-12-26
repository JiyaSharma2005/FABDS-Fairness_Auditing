import io
import json
from datetime import datetime
from typing import Any
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
    HRFlowable,
)

# FABDS Color Palette
PRIMARY_COLOR = colors.HexColor("#4F46E5")      # Indigo 600
PRIMARY_DARK = colors.HexColor("#3730A3")       # Indigo 800
PRIMARY_LIGHT = colors.HexColor("#EEF2FF")      # Indigo 50
TEXT_MAIN = colors.HexColor("#1F2937")          # Gray 800
TEXT_MUTED = colors.HexColor("#6B7280")         # Gray 500
BORDER_COLOR = colors.HexColor("#E5E7EB")       # Gray 200
SEV_HIGH = colors.HexColor("#EF4444")           # Red 500
SEV_MED = colors.HexColor("#F59E0B")            # Amber 500
SEV_LOW = colors.HexColor("#10B981")            # Emerald 500

def _get_styles():
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=26,
        leading=32,
        textColor=PRIMARY_COLOR,
        spaceAfter=10,
    )
    subtitle_style = ParagraphStyle(
        "CoverSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=13,
        leading=18,
        textColor=TEXT_MUTED,
        spaceAfter=25,
    )
    h1_style = ParagraphStyle(
        "Heading1_Custom",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=15,
        leading=20,
        textColor=PRIMARY_COLOR,
        spaceBefore=14,
        spaceAfter=8,
    )
    h2_style = ParagraphStyle(
        "Heading2_Custom",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=16,
        textColor=PRIMARY_DARK,
        spaceBefore=10,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "Body_Custom",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=TEXT_MAIN,
        spaceAfter=6,
    )
    body_bold = ParagraphStyle(
        "Body_Bold",
        parent=body_style,
        fontName="Helvetica-Bold",
    )
    table_cell = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=11.5,
        textColor=TEXT_MAIN,
    )
    table_header = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8.5,
        leading=11.5,
        textColor=colors.white,
    )

    return {
        "title": title_style,
        "subtitle": subtitle_style,
        "h1": h1_style,
        "h2": h2_style,
        "body": body_style,
        "body_bold": body_bold,
        "table_cell": table_cell,
        "table_header": table_header,
    }

def generate_pdf_report(audit_record: Any) -> bytes:
    """
    Generate an executive Fairness & Bias Audit Report PDF.
    audit_record can be an AuditRecord ORM object or an AuditResponse pydantic model.
    Returns bytes of the generated PDF.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=40,
        rightMargin=40,
        topMargin=40,
        bottomMargin=40,
    )

    styles = _get_styles()
    story = []

    # Safe parsing of record attributes
    audit_id = str(getattr(audit_record, "id", "N/A"))
    model_name = getattr(audit_record, "model_name", "N/A")
    dataset_name = getattr(audit_record, "dataset_name", "N/A")
    status = getattr(audit_record, "status", "N/A")
    num_records = getattr(audit_record, "num_records", 0) or 0
    num_features = getattr(audit_record, "num_features", 0) or 0
    target_col = getattr(audit_record, "target_column", "N/A")
    fav_outcome = getattr(audit_record, "favorable_outcome", "1")
    threshold = getattr(audit_record, "threshold", 0.5)

    created_at = getattr(audit_record, "created_at", None)
    if isinstance(created_at, datetime):
        date_str = created_at.strftime("%B %d, %Y - %H:%M UTC")
    else:
        date_str = str(created_at or datetime.utcnow().strftime("%B %d, %Y - %H:%M UTC"))

    # Parse JSON fields
    def parse_field(field_val: Any, default: Any) -> Any:
        if field_val is None:
            return default
        if isinstance(field_val, (dict, list)):
            return field_val
        try:
            return json.loads(field_val)
        except Exception:
            return default

    sensitive_attrs = parse_field(getattr(audit_record, "sensitive_attributes", None), [])
    if isinstance(sensitive_attrs, str):
        sensitive_attrs = [sensitive_attrs]

    perf_metrics = parse_field(getattr(audit_record, "performance_metrics", None), {})
    fair_metrics = parse_field(getattr(audit_record, "fairness_metrics", None), {})
    group_metrics = parse_field(getattr(audit_record, "group_metrics", None), {})
    bias_findings = parse_field(getattr(audit_record, "bias_findings", None), [])

    # ---------------------------------------------------------
    # 1. COVER PAGE / HEADER
    # ---------------------------------------------------------
    story.append(Spacer(1, 15))
    story.append(Paragraph("FABDS", ParagraphStyle(
        "BrandHeader",
        fontName="Helvetica-Bold",
        fontSize=16,
        textColor=PRIMARY_COLOR,
        spaceAfter=4,
    )))
    story.append(Paragraph("Fairness & Algorithmic Bias Detection System", styles["subtitle"]))
    story.append(HRFlowable(width="100%", thickness=2, color=PRIMARY_COLOR, spaceAfter=20))

    story.append(Paragraph("Automated Algorithmic Audit Report", styles["title"]))
    story.append(Paragraph(
        f"Audit Evaluation Reference: <b>{audit_id}</b><br/>"
        f"Generated On: {date_str} &nbsp;|&nbsp; Status: <b>{status.upper()}</b>",
        styles["body"],
    ))
    story.append(Spacer(1, 15))

    # ---------------------------------------------------------
    # 2. EXECUTIVE SUMMARY
    # ---------------------------------------------------------
    story.append(Paragraph("1. Executive Summary", styles["h1"]))
    story.append(Paragraph(
        "This audit report assesses the fairness, disparate impact, and classification performance "
        "of the uploaded machine learning model against sensitive demographic attributes.",
        styles["body"],
    ))

    summary_data = [
        [Paragraph("<b>Model Name</b>", styles["table_cell"]), Paragraph(str(model_name), styles["table_cell"])],
        [Paragraph("<b>Evaluation Dataset</b>", styles["table_cell"]), Paragraph(str(dataset_name), styles["table_cell"])],
        [Paragraph("<b>Total Records Evaluated</b>", styles["table_cell"]), Paragraph(f"{num_records:,}", styles["table_cell"])],
        [Paragraph("<b>Input Features</b>", styles["table_cell"]), Paragraph(str(num_features), styles["table_cell"])],
        [Paragraph("<b>Target Column (Outcome)</b>", styles["table_cell"]), Paragraph(f"{target_col} (Favorable: {fav_outcome})", styles["table_cell"])],
        [Paragraph("<b>Decision Threshold</b>", styles["table_cell"]), Paragraph(str(threshold), styles["table_cell"])],
        [Paragraph("<b>Audited Sensitive Attributes</b>", styles["table_cell"]), Paragraph(", ".join(sensitive_attrs) if sensitive_attrs else "None", styles["table_cell"])],
    ]
    summary_table = Table(summary_data, colWidths=[180, 330])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F9FAFB")),
        ("BOX", (0, 0), (-1, -1), 1, BORDER_COLOR),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 15))

    # ---------------------------------------------------------
    # 3. MODEL PERFORMANCE OVERVIEW
    # ---------------------------------------------------------
    story.append(Paragraph("2. Model Performance Evaluation", styles["h1"]))
    acc = perf_metrics.get("accuracy", "N/A")
    prec = perf_metrics.get("precision", "N/A")
    rec = perf_metrics.get("recall", "N/A")
    f1 = perf_metrics.get("f1_score", "N/A")
    auc = perf_metrics.get("roc_auc", "N/A")

    perf_data = [
        [
            Paragraph("Accuracy", styles["table_header"]),
            Paragraph("Precision", styles["table_header"]),
            Paragraph("Recall (TPR)", styles["table_header"]),
            Paragraph("F1-Score", styles["table_header"]),
            Paragraph("ROC-AUC", styles["table_header"]),
        ],
        [
            Paragraph(str(acc), styles["table_cell"]),
            Paragraph(str(prec), styles["table_cell"]),
            Paragraph(str(rec), styles["table_cell"]),
            Paragraph(str(f1), styles["table_cell"]),
            Paragraph(str(auc if auc is not None else "N/A"), styles["table_cell"]),
        ],
    ]
    perf_table = Table(perf_data, colWidths=[102, 102, 102, 102, 102])
    perf_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY_COLOR),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(perf_table)
    story.append(Spacer(1, 10))

    # Confusion Matrix
    cm = perf_metrics.get("confusion_matrix")
    if cm and len(cm) == 2:
        tn, fp = cm[0][0], cm[0][1]
        fn, tp = cm[1][0], cm[1][1]
        cm_data = [
            [Paragraph("", styles["table_cell"]), Paragraph("<b>Pred Negative (0)</b>", styles["table_cell"]), Paragraph("<b>Pred Positive (1)</b>", styles["table_cell"])],
            [Paragraph("<b>Actual Negative (0)</b>", styles["table_cell"]), Paragraph(f"TN: {tn:,}", styles["table_cell"]), Paragraph(f"FP: {fp:,}", styles["table_cell"])],
            [Paragraph("<b>Actual Positive (1)</b>", styles["table_cell"]), Paragraph(f"FN: {fn:,}", styles["table_cell"]), Paragraph(f"TP: {tp:,}", styles["table_cell"])],
        ]
        cm_table = Table(cm_data, colWidths=[150, 180, 180])
        cm_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F9FAFB")),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COLOR),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("ALIGN", (1, 1), (-1, -1), "CENTER"),
        ]))
        story.append(Paragraph("<b>Confusion Matrix:</b>", styles["body"]))
        story.append(cm_table)
        story.append(Spacer(1, 15))

    # ---------------------------------------------------------
    # 4. FAIRNESS EVALUATION SCALARS
    # ---------------------------------------------------------
    story.append(Paragraph("3. Fairness & Parity Metrics", styles["h1"]))
    story.append(Paragraph(
        "Summary of statistical disparity metrics evaluated across sensitive demographic attributes. "
        "Differences greater than 0.10 indicate potential algorithmic bias.",
        styles["body"],
    ))

    fair_data = [[
        Paragraph("Sensitive Attribute", styles["table_header"]),
        Paragraph("Demographic Parity Diff", styles["table_header"]),
        Paragraph("Equal Opp Diff (TPR)", styles["table_header"]),
        Paragraph("Equalized Odds Diff", styles["table_header"]),
        Paragraph("FPR Diff", styles["table_header"]),
        Paragraph("FNR Diff", styles["table_header"]),
    ]]

    for attr, s_dict in fair_metrics.items():
        dp_d = s_dict.get("demographic_parity_difference", "N/A")
        eo_d = s_dict.get("equal_opportunity_difference", "N/A")
        eq_d = s_dict.get("equalized_odds_difference", "N/A")
        fp_d = s_dict.get("fpr_difference", "N/A")
        fn_d = s_dict.get("fnr_difference", "N/A")

        fair_data.append([
            Paragraph(f"<b>{attr}</b>", styles["table_cell"]),
            Paragraph(str(dp_d), styles["table_cell"]),
            Paragraph(str(eo_d), styles["table_cell"]),
            Paragraph(str(eq_d), styles["table_cell"]),
            Paragraph(str(fp_d), styles["table_cell"]),
            Paragraph(str(fn_d), styles["table_cell"]),
        ])

    fair_table = Table(fair_data, colWidths=[110, 80, 80, 80, 80, 80])
    fair_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY_COLOR),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("ALIGN", (1, 1), (-1, -1), "CENTER"),
    ]))
    story.append(fair_table)
    story.append(Spacer(1, 15))

    # ---------------------------------------------------------
    # 5. DEMOGRAPHIC GROUP COMPARISON
    # ---------------------------------------------------------
    story.append(Paragraph("4. Demographic Group Breakdown", styles["h1"]))
    for attr, g_dict in group_metrics.items():
        story.append(Paragraph(f"Attribute: <b>{attr}</b>", styles["h2"]))
        grp_rows = [[
            Paragraph("Group", styles["table_header"]),
            Paragraph("Count", styles["table_header"]),
            Paragraph("Pos. Preds", styles["table_header"]),
            Paragraph("Selection Rate", styles["table_header"]),
            Paragraph("TPR (Recall)", styles["table_header"]),
            Paragraph("FPR", styles["table_header"]),
            Paragraph("FNR", styles["table_header"]),
        ]]
        for grp_name, g_stats in g_dict.items():
            grp_rows.append([
                Paragraph(str(grp_name), styles["table_cell"]),
                Paragraph(str(g_stats.get("count", "N/A")), styles["table_cell"]),
                Paragraph(str(g_stats.get("positive_count", "N/A")), styles["table_cell"]),
                Paragraph(str(g_stats.get("selection_rate", "N/A")), styles["table_cell"]),
                Paragraph(str(g_stats.get("tpr", "N/A")), styles["table_cell"]),
                Paragraph(str(g_stats.get("fpr", "N/A")), styles["table_cell"]),
                Paragraph(str(g_stats.get("fnr", "N/A")), styles["table_cell"]),
            ])
        grp_table = Table(grp_rows, colWidths=[90, 60, 60, 80, 75, 75, 70])
        grp_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), PRIMARY_DARK),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COLOR),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("ALIGN", (1, 1), (-1, -1), "CENTER"),
        ]))
        story.append(grp_table)
        story.append(Spacer(1, 10))

    story.append(Spacer(1, 10))

    # ---------------------------------------------------------
    # 6. BIAS FINDINGS
    # ---------------------------------------------------------
    story.append(Paragraph("5. Identified Bias Findings", styles["h1"]))
    if not bias_findings:
        story.append(Paragraph("No significant bias disparities detected.", styles["body"]))
    else:
        for idx, finding in enumerate(bias_findings, 1):
            sev = str(finding.get("severity", "low")).upper()
            sev_color = SEV_HIGH if sev == "HIGH" else (SEV_MED if sev == "MEDIUM" else SEV_LOW)
            attr = finding.get("attribute", "General")
            metric = finding.get("metric", "Disparity")
            desc = finding.get("description", "")
            val = finding.get("value", 0.0)

            finding_box = [
                [
                    Paragraph(f"<b>Finding #{idx}: [{sev}] {attr} - {metric} (Value: {val})</b>", ParagraphStyle(
                        "FindingHeader",
                        fontName="Helvetica-Bold",
                        fontSize=9.5,
                        textColor=sev_color,
                    )),
                ],
                [Paragraph(desc, styles["body"])],
            ]
            t = Table(finding_box, colWidths=[510])
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F9FAFB")),
                ("BOX", (0, 0), (-1, -1), 1, sev_color),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]))
            story.append(t)
            story.append(Spacer(1, 8))

    story.append(Spacer(1, 15))

    # ---------------------------------------------------------
    # 7. RECOMMENDATIONS & MITIGATION
    # ---------------------------------------------------------
    story.append(Paragraph("6. Recommendations & Mitigation Strategies", styles["h1"]))
    recommendations_text = (
        "<b>1. Pre-processing Interventions:</b> Rebalance demographic representations or apply "
        "sample re-weighting (e.g., Fairlearn CorrelationRemover or Reweighing algorithms) to minimize statistical reliance on protected attributes.<br/>"
        "<b>2. In-processing Constraints:</b> Re-train models with fairness regularization constraints "
        "(e.g., ExponentiatedGradient or GridSearch with DemographicParity/EqualizedOdds loss penalty).<br/>"
        "<b>3. Post-processing Threshold Tuning:</b> Calibrate group-specific classification thresholds "
        "(e.g., ThresholdOptimizer) to equalize selection rates or false positive/negative rates.<br/>"
        "<b>4. Continuous Auditing:</b> Periodically re-audit models against incoming production distributions to catch demographic drift."
    )
    story.append(Paragraph(recommendations_text, styles["body"]))
    story.append(Spacer(1, 15))

    # ---------------------------------------------------------
    # 8. METHODOLOGY & LIMITATIONS
    # ---------------------------------------------------------
    story.append(Paragraph("7. Methodology & Limitations", styles["h1"]))
    methodology_text = (
        "<b>Methodology:</b> Audit computations utilize the Fairlearn MetricFrame framework. "
        "Demographic Parity evaluates equal selection rates; Equal Opportunity inspects true positive rates (TPR); "
        "and Equalized Odds enforces equal true and false positive rates.<br/>"
        "<b>Limitations:</b> Observational correlation does not automatically prove malicious discrimination. "
        "Small group sample sizes (<30 samples) increase estimator variance and should be interpreted with caution. "
        "Unobserved confounders not present in the dataset may influence target outcomes."
    )
    story.append(Paragraph(methodology_text, styles["body"]))

    # Build PDF
    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
