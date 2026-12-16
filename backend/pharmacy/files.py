from django.http import FileResponse


def prescription_file_response(prescription):
    """Streams a private file. Callers must check permission first."""
    is_pdf = prescription.file.name.endswith(".pdf")
    response = FileResponse(
        prescription.file.open("rb"),
        as_attachment=is_pdf,
        filename=f"{prescription.reference}{'.pdf' if is_pdf else prescription.file.name[-4:]}",
    )
    response["X-Content-Type-Options"] = "nosniff"
    response["Content-Security-Policy"] = "default-src 'none'; sandbox"
    response["Cache-Control"] = "no-store"
    return response
