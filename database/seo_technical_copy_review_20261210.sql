-- Targeted copy corrections from the 50-page OpenSEO audit. Does not touch unrelated SEO entries.
update public.seo_entries as s
set title=fix.title,description=fix.description,updated_at=now()
from (values
('/','Ometepe Travel | Guía para viajar a Isla de Ometepe','Organiza tu viaje a Ometepe: alojamientos, horarios de barcos, alquiler de motos, experiencias y guías. Consulta disponibilidad con proveedores locales.'),
('/hoteles','Alojamientos en Ometepe | Hoteles, hostales y cabañas','Explora alojamientos en Ometepe: hoteles, hostales y cabañas. Compara comodidades, ubicación y envía consultas de disponibilidad.'),
('/actividades','Experiencias en Ometepe | Kayak, cultura y senderismo','Explora experiencias locales en Ometepe: senderismo, kayak, gastronomía y cultura. Consulta fechas y condiciones con cada proveedor.'),
('/horario-barcos','Horarios de barcos a Ometepe | Ferris desde San Jorge','Consulta horarios de barcos y ferris de San Jorge a Ometepe. Verifica salidas, rutas y posibles cambios directamente con los operadores.'),
('/motos','Alquiler de motos en Ometepe | Scooters y cuatrimotos','Consulta opciones de motos, scooters y cuatrimotos para recorrer Ometepe. Confirma tarifas, condiciones y disponibilidad con el proveedor.'),
('/transporte-terrestre','Transporte en Ometepe | Buses, taxis y traslados','Encuentra rutas de buses, taxis y traslados en Ometepe. Consulta horarios, conexiones y tarifas con los operadores locales.')
) as fix(target_slug,title,description)
where s.target_type='page' and s.language='es' and s.active=true
  and s.target_slug=fix.target_slug
  and (s.title is distinct from fix.title or s.description is distinct from fix.description);
