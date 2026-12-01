import io
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.models.schemas import TopsisRankingItem, TopsisSummary

def generate_excel(rankings: List[TopsisRankingItem], summary: TopsisSummary) -> io.BytesIO:
    """
    Menghasilkan file Excel (.xlsx) berformat resmi menggunakan openpyxl.
    Menggunakan tema warna Deep Royal Blue (#1E40AF) untuk header dan
    kondisional styling untuk kategori Kritis, Sedang, dan Terkendali.
    """
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Hasil Pemeringkatan TOPSIS"
    ws.views.sheetView[0].showGridLines = True

    # Palette Warna
    ROYAL_BLUE = "1E40AF"
    WHITE = "FFFFFF"
    GRAY_LIGHT = "F3F4F6"
    RED_LIGHT = "FEE2E2"
    RED_DARK = "991B1B"
    YELLOW_LIGHT = "FEF3C7"
    YELLOW_DARK = "92400E"
    GREEN_LIGHT = "D1FAE5"
    GREEN_DARK = "065F46"

    # Font & Border styles
    font_title = Font(name="Calibri", size=15, bold=True, color=ROYAL_BLUE)
    font_subtitle = Font(name="Calibri", size=10, italic=True, color="4B5563")
    font_section = Font(name="Calibri", size=11, bold=True, color="1F2937")
    font_header = Font(name="Calibri", size=10, bold=True, color=WHITE)
    font_data = Font(name="Calibri", size=10)
    font_bold = Font(name="Calibri", size=10, bold=True)

    fill_header = PatternFill(start_color=ROYAL_BLUE, end_color=ROYAL_BLUE, fill_type="solid")
    fill_zebra = PatternFill(start_color=GRAY_LIGHT, end_color=GRAY_LIGHT, fill_type="solid")

    fill_kritis = PatternFill(start_color=RED_LIGHT, end_color=RED_LIGHT, fill_type="solid")
    font_kritis = Font(name="Calibri", size=10, bold=True, color=RED_DARK)

    fill_sedang = PatternFill(start_color=YELLOW_LIGHT, end_color=YELLOW_LIGHT, fill_type="solid")
    font_sedang = Font(name="Calibri", size=10, bold=True, color=YELLOW_DARK)

    fill_terkendali = PatternFill(start_color=GREEN_LIGHT, end_color=GREEN_LIGHT, fill_type="solid")
    font_terkendali = Font(name="Calibri", size=10, bold=True, color=GREEN_DARK)

    thin_border_side = Side(border_style="thin", color="D1D5DB")
    border_data = Border(left=thin_border_side, right=thin_border_side, top=thin_border_side, bottom=thin_border_side)

    # 1. Judul Dokumen
    ws.merge_cells("A1:M1")
    ws["A1"] = "PEMETAAN TITIK BUTA INTERVENSI STUNTING PROVINSI JAWA TENGAH"
    ws["A1"].font = font_title
    ws["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 25

    ws.merge_cells("A2:M2")
    ws["A2"] = "Sistem Pendukung Keputusan Berbasis Metode Hibrida AHP & TOPSIS (Data Agregasi 2021-2024)"
    ws["A2"].font = font_subtitle
    ws["A2"].alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[2].height = 18

    # 2. Ringkasan Statistik
    ws["A4"] = "RINGKASAN HASIL ANALISIS:"
    ws["A4"].font = font_section

    ws["A5"] = "Total Kabupaten/Kota:"
    ws["B5"] = summary.total_wilayah
    ws["B5"].font = font_bold

    ws["D5"] = "Prioritas Kritis:"
    ws["E5"] = summary.total_kritis
    ws["E5"].font = font_kritis

    ws["G5"] = "Dipertimbangkan (Sedang):"
    ws["H5"] = summary.total_sedang
    ws["H5"].font = font_sedang

    ws["J5"] = "Terkendali:"
    ws["K5"] = summary.total_terkendali
    ws["K5"].font = font_terkendali

    ws["A6"] = f"Waktu Export: {datetime.now().strftime('%d %B %Y %H:%M:%S')}"
    ws["A6"].font = font_subtitle

    # 3. Header Tabel (Baris 8)
    headers = [
        "Peringkat", "Kode", "Kabupaten / Kota",
        "C1 Stunting (%)", "C2 ASI Eks (%)", "C3 Imunisasi (%)",
        "C4 TTD Bumil (%)", "C5 Sanitasi (%)", "C6 Air Minum (%)",
        "Jarak D+", "Jarak D-", "Nilai Preferensi (Vi)", "Kategori Intervensi"
    ]
    header_row = 8
    ws.row_dimensions[header_row].height = 28

    for col_idx, header_text in enumerate(headers, start=1):
        cell = ws.cell(row=header_row, column=col_idx, value=header_text)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border_data

    # 4. Data Baris
    start_row = 9
    for r_idx, r in enumerate(rankings, start=start_row):
        ws.row_dimensions[r_idx].height = 20
        row_values = [
            r.ranking,
            r.kode,
            r.wilayah,
            r.c1,
            r.c2,
            r.c3,
            r.c4,
            r.c5,
            r.c6,
            r.d_pos,
            r.d_neg,
            r.vi,
            r.kategori
        ]

        is_even = (r_idx % 2 == 0)
        current_fill = fill_zebra if is_even else None

        for c_idx, val in enumerate(row_values, start=1):
            cell = ws.cell(row=r_idx, column=c_idx, value=val)
            cell.font = font_data
            cell.border = border_data
            if current_fill:
                cell.fill = current_fill

            # Format spesifik per kolom
            if c_idx in [1, 2]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
            elif c_idx == 3:
                cell.alignment = Alignment(horizontal="left", vertical="center")
            elif c_idx in [4, 5, 6, 7, 8, 9]:
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "#,##0.00"
            elif c_idx in [10, 11]:
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "0.000000"
            elif c_idx == 12:
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "0.000000"
                cell.font = font_bold
            elif c_idx == 13:
                cell.alignment = Alignment(horizontal="center", vertical="center")
                if "Kritis" in r.kategori:
                    cell.fill = fill_kritis
                    cell.font = font_kritis
                elif "Sedang" in r.kategori:
                    cell.fill = fill_sedang
                    cell.font = font_sedang
                else:
                    cell.fill = fill_terkendali
                    cell.font = font_terkendali

    # Atur lebar kolom otomatis
    for col in ws.columns:
        col_letter = get_column_letter(col[0].column)
        max_len = 0
        for cell in col:
            val_str = str(cell.value or "")
            if cell.row > 6:
                max_len = max(max_len, len(val_str))
        ws.column_dimensions[col_letter].width = max(max_len + 4, 12)

    ws.column_dimensions["C"].width = 28 # Nama Wilayah
    ws.column_dimensions["M"].width = 24 # Kategori

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output


def generate_pdf(rankings: List[TopsisRankingItem], summary: TopsisSummary) -> io.BytesIO:
    """
    Menghasilkan laporan PDF resmi menggunakan ReportLab dalam format Landscape A4.
    """
    try:
        from reportlab.lib.pagesizes import A4, landscape
        from reportlab.lib import colors
        from reportlab.lib.units import cm
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
        )
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    except ImportError:
        # Fallback jika reportlab belum terpasang
        raise RuntimeError("Pustaka 'reportlab' belum terpasang. Jalankan: pip install reportlab")

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        rightMargin=1.5 * cm,
        leftMargin=1.5 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.5 * cm
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=15,
        leading=18,
        textColor=colors.HexColor("#1E40AF"),
        alignment=1 # Center
    )
    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#4B5563"),
        alignment=1
    )
    cell_style = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=9
    )
    cell_header_style = ParagraphStyle(
        "TableCellHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=9,
        textColor=colors.white,
        alignment=1
    )

    elements = []

    # Judul
    elements.append(Paragraph("PEMETAAN TITIK BUTA INTERVENSI STUNTING PROVINSI JAWA TENGAH", title_style))
    elements.append(Paragraph("Sistem Pendukung Keputusan Berbasis Metode Hibrida AHP & TOPSIS (Data Agregasi 2021-2024)", subtitle_style))
    elements.append(Spacer(1, 0.4 * cm))

    # Ringkasan Box Table
    summary_data = [
        [
            Paragraph("<b>Total Wilayah:</b> 35 Kab/Kota", cell_style),
            Paragraph(f"<b>Prioritas Kritis:</b> <font color='#991B1B'>{summary.total_kritis}</font>", cell_style),
            Paragraph(f"<b>Dipertimbangkan (Sedang):</b> <font color='#92400E'>{summary.total_sedang}</font>", cell_style),
            Paragraph(f"<b>Terkendali:</b> <font color='#065F46'>{summary.total_terkendali}</font>", cell_style),
            Paragraph(f"<b>Tanggal:</b> {datetime.now().strftime('%d/%m/%Y')}", cell_style)
        ]
    ]
    summary_table = Table(summary_data, colWidths=[5 * cm, 4.5 * cm, 5.5 * cm, 4 * cm, 4 * cm])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F3F4F6")),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#D1D5DB")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 0.4 * cm))

    # Data Tabel Utama
    table_headers = [
        "Rank", "Kode", "Kabupaten/Kota",
        "C1 (%)", "C2 (%)", "C3 (%)", "C4 (%)", "C5 (%)", "C6 (%)",
        "D+", "D-", "Nilai Vi", "Kategori Intervensi"
    ]
    table_data = [[Paragraph(f"<b>{h}</b>", cell_header_style) for h in table_headers]]

    for r in rankings:
        kat_color = "#991B1B" if "Kritis" in r.kategori else ("#92400E" if "Sedang" in r.kategori else "#065F46")
        row = [
            Paragraph(f"<b>{r.ranking}</b>", ParagraphStyle("C", parent=cell_style, alignment=1)),
            Paragraph(r.kode, ParagraphStyle("C", parent=cell_style, alignment=1)),
            Paragraph(r.wilayah, cell_style),
            Paragraph(f"{r.c1:.2f}", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"{r.c2:.2f}", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"{r.c3:.2f}", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"{r.c4:.2f}", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"{r.c5:.2f}", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"{r.c6:.2f}", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"{r.d_pos:.4f}", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"{r.d_neg:.4f}", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"<b>{r.vi:.4f}</b>", ParagraphStyle("R", parent=cell_style, alignment=2)),
            Paragraph(f"<b><font color='{kat_color}'>{r.kategori}</font></b>", cell_style)
        ]
        table_data.append(row)

    col_widths = [
        1.2 * cm, 1.4 * cm, 4.8 * cm,
        1.6 * cm, 1.6 * cm, 1.6 * cm, 1.6 * cm, 1.6 * cm, 1.6 * cm,
        1.8 * cm, 1.8 * cm, 1.8 * cm, 4.5 * cm
    ]
    main_table = Table(table_data, colWidths=col_widths, repeatRows=1)
    main_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E40AF")),
        ("ALIGN", (0, 0), (-1, 0), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F9FAFB")]),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    elements.append(main_table)

    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_template_excel(kriteria_list: Optional[List[Dict[str, Any]]] = None) -> io.BytesIO:
    """
    Menghasilkan file template Excel (.xlsx) resmi untuk import dataset alternatif.
    Memiliki 2 sheet:
      1. Data_Alternatif : Template header dinamis dengan format <Nama Kriteria>\n(Benefit/Cost)
         dan 3 baris data contoh realistis.
      2. Panduan_Pengisian : Panduan lengkap kriteria C1-C6, format angka, dan aturan import.
    """
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter

    if kriteria_list is None:
        try:
            from app.core.state import app_state
            kriteria_list = app_state.get_kriteria_list()
        except Exception:
            from app.core.state import DEFAULT_KRITERIA_DATA
            kriteria_list = DEFAULT_KRITERIA_DATA

    wb = openpyxl.Workbook()

    # Palette Warna Master Design
    ROYAL_BLUE = "1E40AF"
    WHITE = "FFFFFF"
    GRAY_LIGHT = "F8FAFC"
    GRAY_BORDER = "CBD5E1"
    TEXT_DARK = "0F172A"
    TEXT_MUTED = "475569"
    BLUE_LIGHT = "EFF6FF"

    thin_border = Border(
        left=Side(style="thin", color=GRAY_BORDER),
        right=Side(style="thin", color=GRAY_BORDER),
        top=Side(style="thin", color=GRAY_BORDER),
        bottom=Side(style="thin", color=GRAY_BORDER)
    )

    # =========================================================================
    # SHEET 1: Data_Alternatif
    # =========================================================================
    ws1 = wb.active
    ws1.title = "Data_Alternatif"
    ws1.views.sheetView[0].showGridLines = True

    # Urutkan kriteria berdasarkan urutan C1 s.d. C6
    kriteria_sorted = sorted(
        kriteria_list,
        key=lambda x: x.get("urutan", 0) or int(str(x.get("kode", "C1")).replace("C", "") or 0)
    )

    headers = ["Wilayah"]
    for k in kriteria_sorted[:6]:
        nama = k.get("nama", "").strip()
        satuan = k.get("satuan", "%").strip()
        if satuan and f"({satuan})" not in nama:
            display_name = f"{nama} ({satuan})"
        else:
            display_name = nama
        
        atribut = k.get("atribut", "cost").strip()
        tipe = "Benefit" if atribut.lower() == "benefit" else "Cost"
        headers.append(f"{display_name}\n({tipe})")

    headers.extend(["Latitude (Opsional)", "Longitude (Opsional)"])

    # Baris header 38pt agar teks multi-line wrap_text terlihat penuh & rapi
    ws1.row_dimensions[1].height = 38

    for col_idx, h_text in enumerate(headers, start=1):
        cell = ws1.cell(row=1, column=col_idx, value=h_text)
        cell.font = Font(name="Calibri", size=10, bold=True, color=WHITE)
        cell.fill = PatternFill(start_color=ROYAL_BLUE, end_color=ROYAL_BLUE, fill_type="solid")
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = thin_border

    # 3 Baris Contoh Data Realistis (Jawa Tengah) beserta contoh koordinat opsional
    example_data = [
        ["Kabupaten Brebes", 25.03, 72.18, 92.60, 50.77, 89.98, 91.43, -6.8731, 109.0422],
        ["Kabupaten Temanggung", 25.45, 70.25, 87.25, 80.35, 86.55, 95.41, -7.3164, 110.1753],
        ["Kota Semarang", 14.65, 79.28, 96.75, 97.56, 98.98, 99.38, -6.9932, 110.4203]
    ]

    for r_idx, row_vals in enumerate(example_data, start=2):
        ws1.row_dimensions[r_idx].height = 20
        for c_idx, val in enumerate(row_vals, start=1):
            cell = ws1.cell(row=r_idx, column=c_idx, value=val)
            cell.font = Font(name="Calibri", size=10, color=TEXT_DARK)
            cell.border = thin_border
            if c_idx == 1:
                cell.alignment = Alignment(horizontal="left", vertical="center")
            elif c_idx >= 8:
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "0.0000"
            else:
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "#,##0.00"

    # Lebar Kolom: Wilayah 28, Kriteria 26, Koordinat 22 agar tidak terpotong
    ws1.column_dimensions["A"].width = 28
    for col_letter in ["B", "C", "D", "E", "F", "G"]:
        ws1.column_dimensions[col_letter].width = 26
    for col_letter in ["H", "I"]:
        ws1.column_dimensions[col_letter].width = 22

    # =========================================================================
    # SHEET 2: Panduan_Pengisian
    # =========================================================================
    ws2 = wb.create_sheet(title="Panduan_Pengisian")
    ws2.views.sheetView[0].showGridLines = True

    # Judul Panduan
    ws2.merge_cells("A1:E1")
    ws2["A1"] = "PANDUAN & PETUNJUK FORMAT IMPORT DATA ALTERNATIF"
    ws2["A1"].font = Font(name="Calibri", size=14, bold=True, color=ROYAL_BLUE)
    ws2["A1"].alignment = Alignment(horizontal="left", vertical="center")
    ws2.row_dimensions[1].height = 24

    ws2["A2"] = "Sistem Pendukung Keputusan Pemetaan Titik Buta Stunting Jawa Tengah (AHP-TOPSIS)"
    ws2["A2"].font = Font(name="Calibri", size=10, italic=True, color=TEXT_MUTED)

    # Tabel Deskripsi Kriteria
    guide_headers = ["Kode", "Nama Indikator", "Atribut", "Satuan", "Interpretasi SPK"]
    ws2.row_dimensions[4].height = 24
    for c_idx, h_text in enumerate(guide_headers, start=1):
        cell = ws2.cell(row=4, column=c_idx, value=h_text)
        cell.font = Font(name="Calibri", size=10, bold=True, color=WHITE)
        cell.fill = PatternFill(start_color=ROYAL_BLUE, end_color=ROYAL_BLUE, fill_type="solid")
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border

    guide_rows = [
        ["C1", "Prevalensi Stunting Balita", "Benefit", "%", "Nilai tinggi = Beban stunting tinggi (Urgensi darurat)"],
        ["C2", "Cakupan ASI Eksklusif (0–5 Bulan)", "Cost", "%", "Nilai rendah = Defisit intervensi (Prioritas titik buta)"],
        ["C3", "Imunisasi Dasar Lengkap", "Cost", "%", "Nilai rendah = Defisit intervensi (Prioritas titik buta)"],
        ["C4", "Ibu Hamil Dapat TTD (Min. 90 Tablet)", "Cost", "%", "Nilai rendah = Defisit intervensi (Prioritas titik buta)"],
        ["C5", "Akses Sanitasi Layak (Jamban Sehat)", "Cost", "%", "Nilai rendah = Defisit intervensi (Prioritas titik buta)"],
        ["C6", "Akses Air Minum Layak & Terlindung", "Cost", "%", "Nilai rendah = Defisit intervensi (Prioritas titik buta)"]
    ]

    for r_idx, r_vals in enumerate(guide_rows, start=5):
        ws2.row_dimensions[r_idx].height = 20
        for c_idx, val in enumerate(r_vals, start=1):
            cell = ws2.cell(row=r_idx, column=c_idx, value=val)
            cell.font = Font(name="Calibri", size=9, color=TEXT_DARK)
            cell.border = thin_border
            if c_idx in [1, 3, 4]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center")

    # Aturan & Tips Pengisian
    start_rules = 12
    ws2.cell(row=start_rules, column=1, value="ATURAN & TIPS PENGISIAN:").font = Font(name="Calibri", size=11, bold=True, color=ROYAL_BLUE)
    
    rules = [
        "1. Nama Kolom Header: Mendukung format baru nama indikator (contoh: 'Prevalensi Stunting (%)\\n(Benefit)') maupun format kode singkat (Wilayah, C1, C2, C3, C4, C5, C6).",
        "2. Format Angka: Masukkan nilai persentase secara numerik (misal: 25.03 bukan 25.03%). Jangan menambahkan simbol % pada sel.",
        "3. Tanda Desimal: Sistem mendukung tanda titik (.) maupun koma (,) untuk pecahan desimal.",
        "4. Dukungan Multi-Sheet Tahunan: Fitur import mendukung file dengan 1 sheet maupun multi-sheet (misal sheet '2021', '2022', '2023', '2024') di mana sistem akan otomatis menghitung rata-rata capaiannya.",
        "5. Koordinat Peta (Opsional): Kolom 'Latitude (Opsional)' dan 'Longitude (Opsional)' dapat diisi untuk wilayah di mana saja (contoh: -6.9932 dan 110.4203), atau dikosongkan jika belum tersedia.",
        "6. Sheet Panduan ini otomatis diabaikan oleh sistem saat file diimpor kembali, sehingga Anda dapat langsung menyimpan data di sheet 'Data_Alternatif'."
    ]

    for idx, rule_text in enumerate(rules, start=start_rules + 1):
        ws2.row_dimensions[idx].height = 18
        cell = ws2.cell(row=idx, column=1, value=rule_text)
        cell.font = Font(name="Calibri", size=9, color=TEXT_MUTED)

    # Lebar kolom Sheet 2
    ws2.column_dimensions["A"].width = 10
    ws2.column_dimensions["B"].width = 38
    ws2.column_dimensions["C"].width = 12
    ws2.column_dimensions["D"].width = 10
    ws2.column_dimensions["E"].width = 55

    # Aktifkan kembali Sheet 1 saat file dibuka pengguna
    wb.active = ws1

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output
