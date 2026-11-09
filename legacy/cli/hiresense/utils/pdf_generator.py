import os
try:
    from fpdf import FPDF
except ImportError:
    FPDF = None

class PDFGenerator:
    def generate_report(self, session_data: dict, filename: str):
        if FPDF is None:
            print("Error: fpdf library not installed. Cannot generate PDF.")
            print(f"Please run: pip install -r requirements.txt")
            # Fallback to text file
            with open(filename.replace(".pdf", ".txt"), "w") as f:
                f.write(str(session_data))
            return

        pdf = FPDF()
        pdf.add_page()
        pdf.set_font("Arial", size=12)
        
        pdf.cell(200, 10, txt="HireSense Interview Report", ln=1, align="C")
        pdf.ln(10)
        
        pdf.set_font("Arial", size=10)
        pdf.cell(200, 10, txt=f"Date: {session_data.get('date')}", ln=1)
        pdf.cell(200, 10, txt=f"Role: {session_data.get('role')}", ln=1)
        pdf.cell(200, 10, txt=f"Score: {session_data.get('score')}/10", ln=1)
        
        pdf.ln(10)
        pdf.set_font("Arial", 'B', 12)
        pdf.cell(200, 10, txt="Detailed Feedback", ln=1)
        
        pdf.set_font("Arial", size=10)
        for item in session_data.get('details', []):
            q = item['question']
            a = item['answer']
            f = item['feedback']
            
            pdf.set_text_color(0, 0, 128)
            pdf.multi_cell(0, 10, txt=f"Q: {q}")
            pdf.set_text_color(0, 0, 0)
            pdf.multi_cell(0, 10, txt=f"A: {a}")
            pdf.set_text_color(128, 0, 0)
            pdf.multi_cell(0, 10, txt=f"Feedback: {f}")
            pdf.ln(5)
            
        pdf.output(filename)
        print(f"PDF Report saved to {filename}")
