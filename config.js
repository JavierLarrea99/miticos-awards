// =============================================================
//  AJUSTES DE LA WEB
// =============================================================
window.CONFIG = {
  // Supabase → Project Settings → API (la clave "anon" es pública: los permisos los pone la base de datos)
  SUPABASE_URL: "https://zhgvaufvhwsthtywkyih.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpoZ3ZhdWZ2aHdzdGh0eXdreWloIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MzIxMzgsImV4cCI6MjExMTMwODEzOH0.UpT56FxxDQB3wvLMpSJYWXAPor_mgbS395fdlCxN0kA",

  // Entrar con Google: el "ID de cliente" de Google Cloud (es público, no es una contraseña).
  // Mientras esté vacío, el botón de Google no sale y se entra con el correo.
  GOOGLE_CLIENT_ID: "920142845505-ehdajhhcafrne2ebm398r5lsqsapo6s3.apps.googleusercontent.com",

  // Fecha y hora de la gala y del cierre (formato AAAA-MM-DDTHH:MM). null = sin fecha.
  FECHA_GALA: null,          // ej: "2027-01-03T21:00"
  FECHA_CIERRE: null,        // ej: "2027-01-02T23:59" (solo informa; la votación se cierra desde el Panel)

  // Una categoría con menos nominados que esto sale como "próximamente"
  MIN_NOMINADOS: 3,
};
