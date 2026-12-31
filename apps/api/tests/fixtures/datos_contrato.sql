-- Datos ficticios mínimos para comparar Django vs FastAPI (fase 1).
-- Todas las claves y valores son inventados para pruebas.

INSERT INTO escnivus (cnuclave, cnudescri) VALUES
    ('01', 'CAJERO'),
    ('05', 'ADMINISTRADOR');

INSERT INTO auth_user (id, password, is_superuser, username, first_name, last_name, email, is_staff, is_active, date_joined)
VALUES (1, 'pbkdf2_sha256$1000$SalFicticia0123456789A$5Ds1ykkG3gXdAhcjuIHw7Bq83FMbXUAFcof5fMEB0WQ=', false, 'contrato', 'Usuario', 'Contrato', 'contrato@x.test', false, true, '2026-01-01 10:00:00+00');

INSERT INTO escusuar (cusclave, cususuario, cucontras, cunivusu_id, cusnombre, cusapelli, cusemail, cusalmace, custelef, cusactivo, cusfecing, cusfecult) VALUES
    ('000001', 'contrato', 'pbkdf2_sha256$1000$SalFicticia0123456789A$5Ds1ykkG3gXdAhcjuIHw7Bq83FMbXUAFcof5fMEB0WQ=', '05', 'Usuario', 'Contrato', 'contrato@x.test', 'A', '555-0100', true, '2025-01-01 10:00:00+00', '2026-01-02 03:04:05+00'),
    ('000002', 'otro', 'pbkdf2_sha256$1000$SalFicticia0123456789A$5Ds1ykkG3gXdAhcjuIHw7Bq83FMbXUAFcof5fMEB0WQ=', '01', 'Otro', 'Usuario', 'otro@x.test', 'B', NULL, false, '2025-02-01 10:00:00+00', NULL);

INSERT INTO usuarios_perfilusuario (user_id, cusclave, cunivusu_id, custelef, cusactivo, cusfecult)
VALUES (1, '000001', '05', '555-0100', true, '2026-01-02 03:04:05+00');

INSERT INTO escmarca (cmaclave, cmadescri) VALUES ('M1', 'Marca Uno'), ('M2', 'Marca Dos');

INSERT INTO escunime (cumclave, cumdescri, cumentero) VALUES ('PZ', 'PIEZA', true), ('KG', 'KILO', false);

INSERT INTO eschacie (chaclave, chadescri, chainivig, chafinvig, chaivatra, chaieps, chacomple) VALUES
    ('H1', 'Hacienda Uno', '2025-01-15', 'A1', 'TASA1', 'EPS1', 'COMP1'),
    ('H2', 'Hacienda Dos', NULL, NULL, NULL, NULL, NULL);

INSERT INTO escartic (carclave, cardescri, carcodbar, carmarca, carjiro, cariva, carunimed, carfiltr1, carfiltr2, carclahac, cardolar, cartipo, carescind) VALUES
    ('A1', 'Articulo Uno', '750001', 'M1', 'JIRO1', 16.00, 'PZ', true, false, 'H1', false, 'NORMAL', false),
    ('A2', 'Articulo Dos', '750002', 'M2', 'JIRO2', 0.00, 'KG', false, true, 'H2', true, 'SERVICIO', true);

INSERT INTO estparam (paiva, paalmacen, papuntven, parfc, panombre, parazosoc, padirecci, paimagen, paticket, pafechcor, pamontini, pausb, pafactura, patamatiq, paservcli, pafesvear, pafechape, pafechinv) VALUES
    (16.0, 'A', '1', 'RFC001', 'Empresa Uno', 'Razon Uno', 'Calle 1', 'logo.png', 'T1', '2025-01-15 10:20:30+00', 100.50, 'USB1', 'FACT1', 2, true, '2025-02-01', '2025-03-01', '2025-04-01 12:00:00+00');

INSERT INTO esdplaes (pealmacen, peaplinub, pemastnub, pemastloc, pealmaser, petriger, peestado, pefechmod, pegananc1, peescala1, pemonpre1) VALUES
    ('A', 'A', '1', '2', true, true, true, '2025-01-15', 1.100, 10.500, 1.000),
    ('B', 'B', '2', '3', false, false, false, '2025-02-20', 1.200, 20.750, 2.000);

INSERT INTO esdartal (aaalmacen, aaarticul, aacostpro, aaulticos, aatriger, aaultidoc, aainditie, aainventa, aaestock, aasituaci, aaproceso, aaactivo, aaubicaci, aaprecio1, aaprecio2, aagananc1, aaescala1, aamonpre1, aaindiexp) VALUES
    ('A', 'A1', 10.500, 11.250, true, 'DOC1', 1.000, 100.00, 5.00, true, false, true, 'UBI1', 15.00, 16.50, 1.100, 10.500, 1.000, 1.000),
    ('B', 'A1', 12.000, 12.500, true, 'DOC2', 1.000, 80.00, 0.00, true, false, false, 'UBI2', 18.00, 19.50, 1.200, 20.750, 2.000, 1.000);

INSERT INTO estinven ("INCONSECU", "INA", "INB", "INC", "IND", "INFECHINI", "INFECHTER", "INESTADO", "INPERDIDA", "INGANANCI", "INRESPONS", "INCONFIGU") VALUES
    ('IF00001', true, false, true, false, '2025-03-01 08:00:00+00', '2025-03-02 09:30:00+00', false, 10.25, 20.50, 'RESP UNO', true),
    ('IF00002', false, true, false, true, NULL, NULL, true, NULL, NULL, 'RESP DOS', false);

INSERT INTO esdinven ("INCONSINV", "INFECHHOR", "INARTICUL", "ININVEA", "ININVEB", "ININVEC", "ININVED", "INCOSTINA", "INCOSTINB", "INCOSTINC", "INCOSTIND", "INRESULTA", "INESTADO", "INOBSERVA", "INCANTIDA", "INFECHCOM", "INDESCRI") VALUES
    ('IF00001', '2025-03-01 10:15:00+00', 'A1', 10.000, 9.500, 0.000, 0.000, 5.50, 5.25, NULL, NULL, 'A', false, 'Sin diferencia', 10.00, '2025-03-02', 'Detalle Uno'),
    ('IF00001', '2025-03-01 10:15:00+00', 'A2', 0.000, 0.000, 3.000, 2.500, NULL, NULL, 4.00, 3.75, 'B', true, 'Observacion', 3.00, NULL, 'Detalle Dos');

INSERT INTO escprove (cprclave, cprnombre, cprrfc, cprdirecc, cprtelefo, cpremail, cprbanco, cprclabe, cprcuenta, cprobserv, cprclave1) VALUES
    ('PR1', 'Proveedor Uno', 'RFP010101AB1', 'Calle Prov 1', '555-1000', 'prov1@x.test', 'BANCO1', '012345678901234567', '123456', 'Obs 1', 'P1'),
    ('PR2', 'Proveedor Dos', 'RFP020202CD2', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);

INSERT INTO escclien (cclrfc, cclnombre, ccldirecc, ccltelefo, cclobserv, cclcalle, cclcoloni, cclcp, cclestado, ccllocali, cclmunici, cclnumeex, cclnumein, cclpais, cclrefere, cclemail, ccluso, cclregfis, cclregtri) VALUES
    ('CLI010101AB1', 'Cliente Uno', 'Dir 1', '555-2000', 'Obs cli 1', 'Calle 1', 'Col 1', '01000', 'CDMX', 'Local 1', 'Mun 1', '10', '20', 'MEX', 'Ref 1', 'cli1@x.test', 'G01', '601', 'REG1'),
    ('CLI020202CD2', 'Cliente Dos', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);

INSERT INTO escconce (ccoclave, ccodescri, ccotipcon, ccotriger) VALUES
    ('C01', 'Concepto Uno', true, true),
    ('C02', 'Concepto Dos', false, false);

INSERT INTO escemple (emconsecu, emalmacen, emnombre, emfeching, emfechter, emfechnac, emdirecci, emtelefon, ememail, empuesto, emrespons, emnomina, emformpag, emsueldo, empseudon) VALUES
    ('E000001', 'A', 'Empleado Uno', '2025-01-15', '2026-01-15', '1990-05-20', 'Dir Emp 1', '555-3000', 'emp1@x.test', 'Puesto 1', 'Resp 1', true, '01', 12345.67, 'E1'),
    ('E000002', 'B', 'Empleado Dos', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, NULL, NULL);

INSERT INTO escproce (cprclave, cprdescri, cprobserv, cpractivo) VALUES
    ('P1', 'Proceso Uno', 'Obs proceso 1', true),
    ('P2', 'Proceso Dos', NULL, false);

INSERT INTO esdgasto (gaconsecu, gafecha, gaconcept, gamontefe, gacantida, gamontche, ganumeche, gafolio, gadescrip, gaaplicac, gaestado, gaalmacen) VALUES
    ('G00001', '2025-01-15', 'C01', 120.50, 2.00, 241.00, 'CHEQ1', 'F0001', 'Gasto Uno', 'A', true, 'A'),
    ('G00002', NULL, 'C02', 50.00, 1.00, 50.00, NULL, NULL, 'Gasto Dos', NULL, false, NULL);

INSERT INTO escalmtr (catclave, catdescri, catclipro) VALUES
    ('T', 'Traspaso Uno', 'CLAVE1'),
    ('U', 'Traspaso Dos', NULL);

INSERT INTO escuso (cusclave, cusdescri) VALUES ('U01', 'Uso Uno'), ('U02', 'Uso Dos');

INSERT INTO escforpa (cfpclave, cfpdescri) VALUES ('FP', 'Forma Pago'), ('EF', 'Efectivo');

INSERT INTO esctarea (ctaclave, ctadescri, ctainterf, ctacomando, ctaproces, ctamodal, ctaedicio, ctaconsul) VALUES
    ('001', 'Tarea Uno', 'T1', 'CMD1', 'Proceso 1', false, true, false),
    ('002', 'Tarea Dos', 'T2', 'CMD2', NULL, true, false, true);

INSERT INTO esdtarpe (tpconstar_id, tpconsniv_id, tpconsusu_id, tppermiso) VALUES
    ('001', '05', '000001', true),
    ('002', '01', '000002', true);

INSERT INTO estestve (evconsecu, evestado, evfechini, evfechfin, evtipoest, evcondici, evtotaven, evtotacos, evtotaper, evtotaipe, evtotaiga, evtocankg, evtocanpz) VALUES
    ('EV000001', true, '2025-01-01', '2025-01-31', 'MENSUAL', 'Condicion 1', 1000.50, 700.25, 200.00, 50.00, 50.25, 10.50, 20.00),
    ('EV000002', false, '2025-02-01', '2025-02-28', 'SEMANAL', NULL, 500.00, 300.00, 100.00, 50.00, 50.00, 5.00, 10.00);

INSERT INTO esdevear (eaconsest, eadescri, eaarticul, eaunidmed, eacanttot, eatotaven, eatotacos, eatotaper, eatotaipe, eatotaiga, eacanti01, eatotpr01, eatotco01) VALUES
    ('EV000001', 'Descripcion Uno', 'A1', 'PZ', 10.00, 150.00, 105.00, 30.00, 7.50, 7.50, 2.00, 30.00, 21.00),
    ('EV000001', 'Descripcion Dos', 'A2', 'KG', 5.00, 80.00, 60.00, 15.00, 2.50, 2.50, 1.00, 16.00, 12.00);
