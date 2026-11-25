import fs from 'node:fs/promises';
import path from 'node:path';
import {Workbook, SpreadsheetFile} from '@oai/artifact-tool';

const root='C:/PROYECTOS/ETL/CNX_BLOQUE1';
const src='H:/Mi unidad/DIARCO/ROADMAP/IMPLEMENTACION/Incidencias';
const out=path.join(root,'outputs/incidentes_20261125');
const qa=path.join(root,'.build/incidentes_20261125');
await fs.mkdir(out,{recursive:true});
const files=await fs.readdir(src);
function source(n){const f=files.find(x=>x.startsWith(n+' '));if(!f)throw Error('Falta fuente '+n);return f;}
const d=s=>s?new Date(s+'T12:00:00Z'):null;

// Cada fila requiere una respuesta o decisión independiente. Prioridad: propuesta de triage.
const cases=[
 ['01','Incidente','Artículos / altas','Aprobador puede crear artículo sin aprobación','Un usuario aprobador crea un alta manual sin el control esperado. Confirmar segregación y flujo de aprobación.','Antoni Serrano','2026-11-25','Alta','Nuevo','', 'Definir permisos esperados, reproducir con usuario aprobador y bloquear el alta indebida.','','','Antoni Serrano',null,null,null,'1.01','Prueba del formulario: 19/11.'],
 ['02','Incidente','Artículos / SKU','Se acepta un SKU de seis dígitos','El formulario permitió seis dígitos cuando DIARCO indica código SKU de siete.','Antoni Serrano','2026-11-25','Media','Nuevo','', 'Confirmar regla de siete dígitos, validar alta manual y carga masiva, y responder con resultado.','','','Antoni Serrano',null,null,null,'1.02','El año de la fecha en el formulario está truncado; validar.'],
 ['03','Incidente','Artículos / EAN','Validación y mensajes de EAN','Se aceptan longitudes no esperadas; errores 400/500 no orientan al usuario y se pide descripción EAN.','Antoni Serrano','2026-11-25','Media','Nuevo','', 'Definir formatos EAN admitidos, texto de error y si la descripción es obligatoria; aclarar si se consulta GS1.','','','Antoni Serrano',null,null,null,'1.03','La consulta a GS1 requiere definición funcional; no asumir integración.'],
 ['04','Incidente','Artículos / logística','Datos logísticos no visibles al aprobar','La importación carga capas por pallet y bultos por capa, pero el aprobador no los ve.','Antoni Serrano','2026-11-25','Alta','Nuevo','', 'Comparar archivo, persistencia y vista de aprobación; mostrar los campos necesarios para validar.','','','Antoni Serrano',null,null,null,'1.04','Prueba del formulario: 19/11.'],
 ['05','Incidente','Artículos / logística','Dos líneas de unidad para el artículo 22142218','En la ficha logística del artículo 22142218 aparecen dos líneas de unidad con descripciones distintas.','Antoni Serrano','2026-11-25','Media','Nuevo','', 'Revisar origen y reglas de unidades del artículo 22142218; corregir o explicar ambas líneas.','','','Antoni Serrano',null,null,null,'1.04','Se separa del problema de visualización porque requiere diagnóstico distinto.'],
 ['06','Incidente','Artículos / vencimiento','Días mínimos antes del vencimiento sin control','El alta manual acepta cualquier valor para días mínimos antes del vencimiento.','Antoni Serrano','2026-11-25','Media','Nuevo','', 'Acordar rango y unidad válidos con negocio; probar límites, vacío y valores inválidos.','','','Antoni Serrano',null,null,null,'1.05','Prueba del formulario: 19/11.'],
 ['07','Incidente','Carga masiva de artículos','Error en fila 21 de importación','La carga del proveedor MISHKA SA muestra un error en fila 21; el cuadro no permite leerlo completo y el artículo queda sin importar.','Liliana D’Amico',null,'Media','Nuevo','', 'Obtener el Excel de origen y texto completo del error; reproducir fila 21 y devolver causa y corrección.','','','Liliana D’Amico',null,null,null,'1.06','El libro origen consigna 18/11/206; fecha a verificar. Capturas muestran fila 21.'],
 ['08','Incidente','Comprador inteligente / Perecederos','Sugerido 64 kg con pendiente de 32 kg','En un artículo perecedero el sugerido duplica el pendiente de 32 kg; la usuaria espera 32 kg.','Roxana Frutos','2026-11-24','Alta','Nuevo','', 'Reproducir con stock, último ingreso 23/10 y pendiente; comparar cálculo por línea y acordar fórmula.','','','Roxana Frutos',null,null,null,'1.07','Prueba indicada: 17/11.'],
 ['09','Incidente','Comprador inteligente / Perecederos','Sugerencia de compra sin rotación','Se sugiere compra en CM pese a ingreso hace 20 días, falta de rotación y stock de ese ingreso; se espera cero sugerencia.','Roxana Frutos','2026-11-24','Alta','Nuevo','', 'Reproducir SKU y sucursal con ventas, stock y cobertura; documentar por qué sugiere y corregir si aplica.','','','Roxana Frutos',null,null,null,'1.07',''],
 ['10','Incidente','Comprador inteligente / consulta','Shift+Q muestra fechas desordenadas','Las fechas del detalle Shift+Q no se ven en orden cronológico.','Roxana Frutos','2026-11-24','Media','Nuevo','', 'Obtener caso y secuencia esperada; ordenar las fechas y pedir validación con el mismo dato.','','','Roxana Frutos',null,null,null,'1.07',''],
 ['11','Incidente','Comprador inteligente / sucursales','Se pierde la posición de la sucursal seleccionada','Al modificar o recalcular la compra, la vista mueve o reordena sucursales y pierde la posición de trabajo.','Roxana Frutos','2026-11-24','Media','Nuevo','', 'Reproducir modificación y recálculo; conservar selección y posición o acordar comportamiento.','','','Roxana Frutos',null,null,null,'1.07',''],
 ['12','Incidente','Listas de precios','SKU 59776 no aparece en lista','Romina corrigió el código informado a 59776 y afirma que es Sensible PM con precio; la respuesta previa revisó 57776.','Romina Garfi','2026-11-19','Media','Respuesta parcial','19/11: se explicó que una lista vigente requiere nueva versión para agregar artículos y se ajustó un rol. 24/11: Romina corrigió el SKU.','Revisar 59776 en SGM y Connexa, precio y versión vigente; responder sobre el código correcto.','','','Romina Garfi',null,'2026-11-24',null,'1.08','La explicación sobre 57776 no resuelve el caso corregido.'],
 ['13','Incidente','Decomisos / stock','Error al confirmar decomiso en Martínez','La confirmación del decomiso falló en sucursal 38; el stockista dejó de usar Connexa para ajustes.','Carlos Hrabina','2026-11-24','Alta','Corregido por validar','25/11 16:57: se informó y validó técnicamente EXECUTE sobre Z_GET_NUMERADOR para connexa-api en DiarcoP de sucursal 38.','Repetir confirmación con Patricio/Carlos; comparar documento y stock Connexa/SGM y adjuntar papeles de trabajo.','','','Carlos Hrabina / Patricio Rodríguez',null,'2026-11-25',null,'1.09','Corrección técnica comunicada; no consta validación operativa posterior.'],
 ['14','Incidente','Listas de precios / variación','La variación debe comparar costo estadístico','La grilla muestra variación de Neto OC; Sebastián pide costo estadístico actual contra el anterior, incluyendo cambios MP/FP.','Sebastián Basconcelo','2026-11-18','Media','En corrección','19/11: Zeetrex reconoció la diferencia y anunció corrección para esa noche. No consta prueba posterior en la carpeta.','Confirmar versión desplegada; ejecutar lista v4/v5 con MP/FP y pedir validación de Sebastián.','','','Sebastián Basconcelo',null,'2026-11-19',null,'1.10','La fecha prometida no acredita corrección ni cierre.'],
 ['15','Incidente','OC madre','OC madre no recupera precios del proveedor','Al crear OC madre faltan precios y se pueden cargar manualmente, con riesgo de alterar condiciones comerciales.','Marcelo Cingolani','2026-11-12','Alta','Nuevo','', 'Definir fuente de precio vigente, bloquear edición indebida y probar OC madre con proveedor/lista real.','','','Marcelo Cingolani',null,null,null,'1.11','Debe acordarse la regla de precio antes de aceptar el circuito.'],
 ['16','Consulta funcional','OC madre','Período de venta en bultos','Marcelo pregunta si la venta en bultos mostrada en OC madre corresponde a los últimos 30 días.','Marcelo Cingolani','2026-11-12','Baja','Definición requerida','', 'Confirmar período, corte y fórmula; documentar la etiqueta en pantalla y responder a Marcelo.','','','Marcelo Cingolani',null,null,null,'1.11','Consulta separada del precio de OC madre.'],
 ['17','Incidente','Comprador inteligente / Barrio','Faltan artículos Cagnoli en planificación','En TEST se ven 5 referencias de 9; cuatro SKU tienen ok_compra=N en SGM y purchase_enabled=false en Connexa.','Paloma Romero','2026-11-20','Alta','En análisis','21/11: análisis técnico identificó los SKU 2685, 15219, 18266 y 18267 excluidos por purchase_enabled=false.','Confirmar con negocio si deben estar habilitados; corregir dato/fuente aprobada y repetir planificación con las 9 referencias.','','','Paloma Romero',null,'2026-11-21',null,'1.12','No cambiar banderas sin validación de DIARCO.'],
 ['18','Mejora','Artículos / visibilidad','Mostrar habilitación de compra y venta','La pantalla general sólo muestra active; no expone purchase_enabled ni sale_allowed, que explican exclusiones.','Eduardo Ettlin','2026-11-21','Media','Definición requerida','21/11: se pidió mostrar los dos indicadores en la pantalla general del producto.','Acordar etiqueta, ubicación y permisos de consulta; implementar y validar con el caso Cagnoli.','','','Paloma Romero / IT DIARCO',null,'2026-11-21',null,'1.12','Relacionado con INC-17; no sustituye la corrección de datos.'],
 ['19','Consulta funcional','Decomisos / control','Definir preparación y autorización del decomiso','IT propuso zona/contenedores, stock no disponible, límites por SKU/contenedor/período, rechazo y acta; falta decisión funcional.','Guillermo Añanos','2026-11-13','A definir','Definición requerida','13/11: propuesta enviada a Auditoría; no consta aprobación de reglas.','Auditoría y Operaciones definen estados, montos, período, rechazos, acta y efecto en stock; convertir en criterios de prueba.','','','Javier Dafonte / Operaciones',null,'2026-11-13',null,'1.13','Definición de proceso; no confundir con el error de permisos INC-13.'],
];

const wb=Workbook.create();
const ws=wb.worksheets.add('Seguimiento');
ws.showGridLines=false;
ws.getRange('A2').values=[['Seguimiento de incidencias Connexa']];
ws.getRange('A3').values=[['Corte 25/11/2026. Prioridades propuestas; estados basados en la evidencia disponible.']];
ws.getRange('A4').values=[['Una fila por asunto que requiere respuesta. Completar responsables, compromisos y validación antes de cerrar.']];
const metrics=[['Casos', '=COUNTA(A9:A208)'],['Abiertos','=B5-COUNTIFS(I9:I208,"Cerrado")'],['Por validar','=COUNTIFS(I9:I208,"Corregido por validar")'],['Sin responsable','=COUNTBLANK(L9:L208)-COUNTBLANK(A9:A208)'],['Sin compromiso','=COUNTBLANK(O9:O208)-COUNTBLANK(A9:A208)']];
for(const [label,value,lc,vc] of metrics.map((x,i)=>[...x,[1,4,7,10,13][i],[2,5,8,11,14][i]])){
  ws.getCell(4,lc-1).values=[[label]];
  ws.getCell(4,vc-1).formulas=[[value]];
}
const headers=['ID','Tipo','Frente / módulo','Asunto','Impacto o criterio esperado','Reportado por','Fecha reporte','Prioridad propuesta','Estado','Respuesta o diagnóstico conocido','Próxima respuesta / acción','Responsable respuesta','Responsable técnico','Valida DIARCO','Fecha compromiso','Última respuesta','Validación usuario','Documento fuente','Nota de seguimiento'];
ws.getRange('A8:S8').values=[headers];
const rows=cases.map(c=>['INC-2026-'+c[0],c[1],c[2],c[3],c[4],c[5],d(c[6]),c[7],c[8],c[9],c[10],c[11],c[12],c[13],d(c[14]),d(c[15]),d(c[16]),c[17].split('+').map(source).join(' / '),c[18]]);
ws.getRange(`A9:S${8+rows.length}`).values=rows;

const navy='#183654', blue='#254C73', ink='#1D344A', muted='#5C6F7B', light='#EAF1F5', input='#FFF3CF';
ws.getRange('A2:S27').format.font={name:'Aptos',size:10,color:ink};
ws.getRange('A2').format.font={name:'Aptos',size:16,bold:true,color:navy};
ws.getRange('A2:S2').format.rowHeight=31;
ws.getRange('A3:S4').format.font={name:'Aptos',size:10,italic:true,color:muted};
ws.getRange('A3:S4').format.rowHeight=19;
for(const col of ['A','D','G','J','M']){
  ws.getRange(`${col}5`).format={fill:light,font:{name:'Aptos',size:10,bold:true,color:ink}};
}
for(const col of ['B','E','H','K','N']){
  ws.getRange(`${col}5`).format={fill:light,font:{name:'Aptos',size:12,bold:true,color:navy}};
}
ws.getRange('A5:S5').format.rowHeight=28;
ws.getRange('A8:S8').format={fill:navy,font:{name:'Aptos',size:10,bold:true,color:'#FFFFFF'},wrapText:true,verticalAlignment:'center',horizontalAlignment:'center'};
ws.getRange('A8:S8').format.rowHeight=39;
ws.getRange(`A9:S${8+rows.length}`).format.wrapText=true;
ws.getRange(`A9:S${8+rows.length}`).format.verticalAlignment='center';
ws.getRange(`A9:S${8+rows.length}`).format.rowHeight=64;
ws.getRange(`L9:M${8+rows.length}`).format.fill=input;
ws.getRange(`O9:O${8+rows.length}`).format.fill=input;
ws.getRange(`Q9:Q${8+rows.length}`).format.fill=input;
ws.getRange(`G9:G${8+rows.length}`).setNumberFormat('dd/mm/yyyy');
ws.getRange(`O9:Q${8+rows.length}`).setNumberFormat('dd/mm/yyyy');
const widths={A:17,B:18,C:27,D:39,E:55,F:24,G:16,H:17,I:22,J:61,K:62,L:24,M:24,N:30,O:19,P:18,Q:19,R:49,S:51};
for(const [col,width] of Object.entries(widths))ws.getRange(`${col}:${col}`).format.columnWidth=width;
ws.getRange('H9:H208').dataValidation={rule:{type:'list',values:['Alta','Media','Baja','A definir']}};
ws.getRange('I9:I208').dataValidation={rule:{type:'list',values:['Nuevo','En análisis','En corrección','Respuesta parcial','Corregido por validar','Definición requerida','Validado','Cerrado']}};
ws.getRange('B9:B208').dataValidation={rule:{type:'list',values:['Incidente','Consulta funcional','Mejora']}};
ws.getRange('I9:I208').conditionalFormats.add('containsText',{text:'Nuevo',format:{fill:'#FBE7E5',font:{color:'#9B2E2B'}}});
ws.getRange('I9:I208').conditionalFormats.add('containsText',{text:'Corregido por validar',format:{fill:'#FFF0C2',font:{color:'#805B00'}}});
ws.getRange('I9:I208').conditionalFormats.add('containsText',{text:'Cerrado',format:{fill:'#E4F3E9',font:{color:'#276A3E'}}});
ws.getRange('H9:H208').conditionalFormats.add('containsText',{text:'Alta',format:{fill:'#FBE7E5',font:{color:'#9B2E2B',bold:true}}});
ws.freezePanes.freezeRows(8);
ws.freezePanes.freezeColumns(2);
const table=ws.tables.add(`A8:S${8+rows.length}`,true,'T_Incidencias_20261125');
table.style='TableStyleLight1';
wb.recalculate();
for(const [name,range] of [['vista_inicial','A2:K13'],['vista_respuestas','I8:S15'],['vista_final','A18:K27']]){
 const preview=await wb.render({sheetName:'Seguimiento',range,scale:1.2,format:'png'});
 await fs.writeFile(path.join(qa,name+'.png'),new Uint8Array(await preview.arrayBuffer()));
}
const check=await wb.inspect({kind:'table',range:'Seguimiento!A5:S11',include:'values,formulas',tableMaxRows:7,tableMaxCols:19,maxChars:4000});
await fs.writeFile(path.join(qa,'inspect.txt'),check.ndjson,'utf8');
const errors=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!',options:{useRegex:true,maxResults:100},summary:'errores de fórmula',maxChars:2000});
await fs.writeFile(path.join(qa,'errors.txt'),errors.ndjson,'utf8');
const output=await SpreadsheetFile.exportXlsx(wb);
await output.save(path.join(out,'DIARCO_Connexa_Seguimiento_Incidencias_20261125.xlsx'));
console.log('cases',cases.length,'output',path.join(out,'DIARCO_Connexa_Seguimiento_Incidencias_20261125.xlsx'));
