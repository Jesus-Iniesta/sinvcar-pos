-- Esquema mínimo de prueba para Testcontainers (sin datos reales).
-- Copiado de los modelos Django de sinvcar-main (backend/apps/*/models.py).
-- Solo define las tablas que usan las fases 0 y 1. No incluye triggers ni funciones.
-- Se aplica una vez al contenedor de PostgreSQL en tests/integration/conftest.py.

CREATE TABLE auth_user (
    id SERIAL NOT NULL,
    password VARCHAR(128) NOT NULL,
    last_login TIMESTAMP WITH TIME ZONE,
    is_superuser BOOLEAN NOT NULL,
    username VARCHAR(150) NOT NULL,
    first_name VARCHAR(150) NOT NULL,
    last_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    is_staff BOOLEAN NOT NULL,
    is_active BOOLEAN NOT NULL,
    date_joined TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (username)
);

CREATE TABLE escalmtr (
    catclave VARCHAR(1) NOT NULL,
    catdescri VARCHAR(30) NOT NULL,
    catclipro VARCHAR(15),
    PRIMARY KEY (catclave)
);

CREATE TABLE escclien (
    cclrfc VARCHAR(20) NOT NULL,
    cclnombre VARCHAR(100) NOT NULL,
    ccldirecc VARCHAR(100),
    ccltelefo VARCHAR(100),
    cclobserv VARCHAR(300),
    cclcalle VARCHAR(50),
    cclcoloni VARCHAR(50),
    cclcp VARCHAR(10),
    cclestado VARCHAR(30),
    ccllocali VARCHAR(50),
    cclmunici VARCHAR(50),
    cclnumeex VARCHAR(30),
    cclnumein VARCHAR(30),
    cclpais VARCHAR(30),
    cclrefere VARCHAR(100),
    cclemail VARCHAR(100),
    ccluso VARCHAR(5),
    cclregfis VARCHAR(3),
    cclregtri VARCHAR(20),
    PRIMARY KEY (cclrfc)
);

CREATE TABLE escconce (
    ccoclave VARCHAR(3) NOT NULL,
    ccodescri VARCHAR(30) NOT NULL,
    ccotipcon BOOLEAN NOT NULL,
    ccotriger BOOLEAN DEFAULT false NOT NULL,
    PRIMARY KEY (ccoclave)
);

CREATE TABLE escemple (
    emconsecu VARCHAR(7) NOT NULL,
    emalmacen VARCHAR(1),
    emnombre VARCHAR(80) NOT NULL,
    emfeching DATE,
    emfechter DATE,
    emfechnac DATE,
    emdirecci VARCHAR(200),
    emtelefon VARCHAR(100),
    ememail VARCHAR(100),
    empuesto VARCHAR(50),
    emrespons VARCHAR(200),
    emnomina BOOLEAN NOT NULL,
    emformpag VARCHAR(2),
    emsueldo NUMERIC(10, 2),
    empseudon VARCHAR(3),
    PRIMARY KEY (emconsecu)
);

CREATE TABLE escforpa (
    cfpclave VARCHAR(2) NOT NULL,
    cfpdescri VARCHAR(20) NOT NULL,
    PRIMARY KEY (cfpclave)
);

CREATE TABLE eschacie (
    chaclave VARCHAR(8) NOT NULL,
    chadescri VARCHAR(147) NOT NULL,
    chainivig DATE,
    chafinvig VARCHAR(15),
    chaivatra VARCHAR(25),
    chaieps VARCHAR(15),
    chacomple VARCHAR(19),
    PRIMARY KEY (chaclave)
);

CREATE TABLE escmarca (
    cmaclave VARCHAR(3) NOT NULL,
    cmadescri VARCHAR(30) NOT NULL,
    PRIMARY KEY (cmaclave)
);

CREATE TABLE escnivus (
    cnuclave VARCHAR(2) NOT NULL,
    cnudescri VARCHAR(150) NOT NULL,
    PRIMARY KEY (cnuclave)
);

CREATE TABLE escproce (
    cprclave VARCHAR(5) NOT NULL,
    cprdescri VARCHAR(100) NOT NULL,
    cprobserv VARCHAR(300),
    cpractivo BOOLEAN NOT NULL,
    PRIMARY KEY (cprclave)
);

CREATE TABLE escprove (
    cprclave VARCHAR(15) NOT NULL,
    cprnombre VARCHAR(100) NOT NULL,
    cprrfc VARCHAR(15),
    cprdirecc VARCHAR(200),
    cprtelefo VARCHAR(15),
    cpremail VARCHAR(100),
    cprbanco VARCHAR(25),
    cprclabe VARCHAR(18),
    cprcuenta VARCHAR(20),
    cprobserv VARCHAR(200),
    cprclave1 VARCHAR(15),
    PRIMARY KEY (cprclave)
);

CREATE TABLE esctarea (
    ctaclave VARCHAR(3) NOT NULL,
    ctadescri VARCHAR(150) NOT NULL,
    ctainterf VARCHAR(15),
    ctacomando VARCHAR(50),
    ctaproces TEXT,
    ctamodal BOOLEAN NOT NULL,
    ctaedicio BOOLEAN NOT NULL,
    ctaconsul BOOLEAN NOT NULL,
    PRIMARY KEY (ctaclave)
);

CREATE TABLE escunime (
    cumclave VARCHAR(2) NOT NULL,
    cumdescri VARCHAR(10) NOT NULL,
    cumentero BOOLEAN NOT NULL,
    PRIMARY KEY (cumclave)
);

CREATE TABLE escuso (
    cusclave VARCHAR(5) NOT NULL,
    cusdescri VARCHAR(30) NOT NULL,
    PRIMARY KEY (cusclave)
);

CREATE TABLE esdgasto (
    gaconsecu VARCHAR(6) NOT NULL,
    gafecha DATE,
    gaconcept VARCHAR(3),
    gamontefe NUMERIC(10, 2) NOT NULL,
    gacantida NUMERIC(10, 2) NOT NULL,
    gamontche NUMERIC(10, 2) NOT NULL,
    ganumeche VARCHAR(30),
    gafolio VARCHAR(5),
    gadescrip VARCHAR(90),
    gaaplicac VARCHAR(1),
    gaestado BOOLEAN NOT NULL,
    gaalmacen VARCHAR(1),
    PRIMARY KEY (gaconsecu)
);

CREATE TABLE esdplaes (
    pealmacen VARCHAR(1) NOT NULL,
    peaplinub VARCHAR(14),
    pemastnub VARCHAR(1),
    pemastloc VARCHAR(1),
    pealmaser BOOLEAN NOT NULL,
    petriger BOOLEAN DEFAULT true NOT NULL,
    peestado BOOLEAN,
    pefechmod DATE,
    pegananc1 NUMERIC(10, 3),
    pegananc2 NUMERIC(10, 3),
    pegananc3 NUMERIC(10, 3),
    pegananc4 NUMERIC(10, 3),
    pegananc5 NUMERIC(10, 3),
    pegananc6 NUMERIC(10, 3),
    pegananc7 NUMERIC(10, 3),
    pegananc8 NUMERIC(10, 3),
    pegananc9 NUMERIC(10, 3),
    peganan10 NUMERIC(10, 3),
    peescala1 NUMERIC(13, 3),
    peescala2 NUMERIC(13, 3),
    peescala3 NUMERIC(13, 3),
    peescala4 NUMERIC(13, 3),
    peescala5 NUMERIC(13, 3),
    peescala6 NUMERIC(13, 3),
    peescala7 NUMERIC(13, 3),
    peescala8 NUMERIC(13, 3),
    peescala9 NUMERIC(13, 3),
    peescal10 NUMERIC(13, 3),
    pemonpre1 NUMERIC(8, 3),
    pemonpre2 NUMERIC(8, 3),
    pemonpre3 NUMERIC(8, 3),
    pemonpre4 NUMERIC(8, 3),
    pemonpre5 NUMERIC(8, 3),
    pemonpre6 NUMERIC(8, 3),
    pemonpre7 NUMERIC(8, 3),
    pemonpre8 NUMERIC(8, 3),
    pemonpre9 NUMERIC(8, 3),
    pemonpr10 NUMERIC(8, 3),
    peindiexp NUMERIC(6, 3) DEFAULT 1 NOT NULL,
    PRIMARY KEY (pealmacen)
);

CREATE TABLE estestve (
    evconsecu VARCHAR(8) NOT NULL,
    evestado BOOLEAN,
    evfechini DATE,
    evfechfin DATE,
    evtipoest VARCHAR(10),
    evcondici TEXT,
    evtotaven NUMERIC(12, 2),
    evtotacos NUMERIC(12, 2),
    evtotaper NUMERIC(12, 2),
    evtotaipe NUMERIC(12, 2),
    evtotaiga NUMERIC(12, 2),
    evtocankg NUMERIC(12, 2),
    evtocanpz NUMERIC(12, 2),
    evcanti01 NUMERIC(12, 2),
    evtotpr01 NUMERIC(12, 2),
    evtotco01 NUMERIC(12, 2),
    evcanti02 NUMERIC(12, 2),
    evtotpr02 NUMERIC(12, 2),
    evtotco02 NUMERIC(12, 2),
    evcanti03 NUMERIC(12, 2),
    evtotpr03 NUMERIC(12, 2),
    evtotco03 NUMERIC(12, 2),
    evcanti04 NUMERIC(12, 2),
    evtotpr04 NUMERIC(12, 2),
    evtotco04 NUMERIC(12, 2),
    evcanti05 NUMERIC(12, 2),
    evtotpr05 NUMERIC(12, 2),
    evtotco05 NUMERIC(12, 2),
    evcanti06 NUMERIC(12, 2),
    evtotpr06 NUMERIC(12, 2),
    evtotco06 NUMERIC(12, 2),
    evcanti07 NUMERIC(12, 2),
    evtotpr07 NUMERIC(12, 2),
    evtotco07 NUMERIC(12, 2),
    evcanti08 NUMERIC(12, 2),
    evtotpr08 NUMERIC(12, 2),
    evtotco08 NUMERIC(12, 2),
    evcanti09 NUMERIC(12, 2),
    evtotpr09 NUMERIC(12, 2),
    evtotco09 NUMERIC(12, 2),
    evcanti10 NUMERIC(12, 2),
    evtotpr10 NUMERIC(12, 2),
    evtotco10 NUMERIC(12, 2),
    evcanti11 NUMERIC(12, 2),
    evtotpr11 NUMERIC(12, 2),
    evtotco11 NUMERIC(12, 2),
    PRIMARY KEY (evconsecu)
);

CREATE TABLE estinven (
    "INCONSECU" VARCHAR(7) NOT NULL,
    "INA" BOOLEAN DEFAULT false NOT NULL,
    "INB" BOOLEAN DEFAULT false NOT NULL,
    "INC" BOOLEAN DEFAULT false NOT NULL,
    "IND" BOOLEAN DEFAULT false NOT NULL,
    "INFECHINI" TIMESTAMP WITH TIME ZONE,
    "INFECHTER" TIMESTAMP WITH TIME ZONE,
    "INESTADO" BOOLEAN DEFAULT false NOT NULL,
    "INPERDIDA" NUMERIC(12, 2),
    "INGANANCI" NUMERIC(12, 2),
    "INRESPONS" VARCHAR(60),
    "INCONFIGU" BOOLEAN DEFAULT false NOT NULL,
    PRIMARY KEY ("INCONSECU")
);

CREATE TABLE estparam (
    id BIGSERIAL NOT NULL,
    paiva NUMERIC(5, 1) NOT NULL,
    paalmacen VARCHAR(1) NOT NULL,
    papuntven VARCHAR(1) NOT NULL,
    parfc VARCHAR(20) NOT NULL,
    panombre VARCHAR(70) NOT NULL,
    parazosoc VARCHAR(70),
    padirecci VARCHAR(100),
    paimagen VARCHAR(100),
    paticket VARCHAR(10),
    patiqudes TEXT,
    pafechcor TIMESTAMP WITH TIME ZONE,
    pamontini NUMERIC(14, 2),
    pausb VARCHAR(10),
    pafactura VARCHAR(8),
    patamatiq INTEGER,
    paservcli BOOLEAN,
    pafesvear DATE,
    patiqupie TEXT,
    papaswfac VARCHAR(128),
    pafechape DATE,
    pafechinv TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (id)
);

CREATE TABLE estrol (
    id SMALLSERIAL NOT NULL,
    rorolserv BOOLEAN DEFAULT false NOT NULL,
    roalmamas VARCHAR(1),
    PRIMARY KEY (id)
);

CREATE TABLE escartic (
    carclave VARCHAR(20) NOT NULL,
    cardescri VARCHAR(70) NOT NULL,
    carcodbar VARCHAR(20),
    carmarca VARCHAR(3) NOT NULL,
    carjiro VARCHAR(35),
    cariva NUMERIC(6, 2),
    carunimed VARCHAR(2) NOT NULL,
    carfiltr1 BOOLEAN,
    carfiltr2 BOOLEAN,
    carclahac VARCHAR(8),
    cardolar BOOLEAN,
    cartipo VARCHAR(35),
    carcospro NUMERIC(10, 3) DEFAULT 1 NOT NULL,
    carultcos NUMERIC(10, 3) DEFAULT 1 NOT NULL,
    carsituac BOOLEAN DEFAULT true NOT NULL,
    cartriger BOOLEAN DEFAULT true NOT NULL,
    carultido VARCHAR(15) DEFAULT '' NOT NULL,
    carproces BOOLEAN DEFAULT false NOT NULL,
    carindexp NUMERIC(6, 3) DEFAULT 1 NOT NULL,
    carescind BOOLEAN NOT NULL,
    PRIMARY KEY (carclave),
    FOREIGN KEY(carmarca) REFERENCES escmarca (cmaclave),
    FOREIGN KEY(carunimed) REFERENCES escunime (cumclave)
);

CREATE TABLE escusuar (
    cusclave VARCHAR(6) NOT NULL,
    cususuario VARCHAR(20) NOT NULL,
    cucontras VARCHAR(128) NOT NULL,
    cunivusu_id VARCHAR(2),
    cusnombre VARCHAR(30) NOT NULL,
    cusapelli VARCHAR(40) NOT NULL,
    cusemail VARCHAR(254) NOT NULL,
    cusalmace VARCHAR(1) NOT NULL,
    custelef VARCHAR(20),
    cusactivo BOOLEAN NOT NULL,
    cusfecing TIMESTAMP WITH TIME ZONE NOT NULL,
    cusfecult TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (cusclave),
    UNIQUE (cususuario),
    FOREIGN KEY(cunivusu_id) REFERENCES escnivus (cnuclave),
    UNIQUE (cusemail)
);

CREATE TABLE esdevear (
    eaconsest VARCHAR(8) NOT NULL,
    eadescri VARCHAR(20) NOT NULL,
    eaarticul VARCHAR(10) NOT NULL,
    eaunidmed VARCHAR(5),
    eacanttot NUMERIC(12, 2),
    eatotaven NUMERIC(12, 2),
    eatotacos NUMERIC(12, 2),
    eatotaper NUMERIC(12, 2),
    eatotaipe NUMERIC(12, 2),
    eatotaiga NUMERIC(12, 2),
    eacanti01 NUMERIC(12, 2),
    eatotpr01 NUMERIC(12, 2),
    eatotco01 NUMERIC(12, 2),
    eacanti02 NUMERIC(12, 2),
    eatotpr02 NUMERIC(12, 2),
    eatotco02 NUMERIC(12, 2),
    eacanti03 NUMERIC(12, 2),
    eatotpr03 NUMERIC(12, 2),
    eatotco03 NUMERIC(12, 2),
    eacanti04 NUMERIC(12, 2),
    eatotpr04 NUMERIC(12, 2),
    eatotco04 NUMERIC(12, 2),
    eacanti05 NUMERIC(12, 2),
    eatotpr05 NUMERIC(12, 2),
    eatotco05 NUMERIC(12, 2),
    eacanti06 NUMERIC(12, 2),
    eatotpr06 NUMERIC(12, 2),
    eatotco06 NUMERIC(12, 2),
    eacanti07 NUMERIC(12, 2),
    eatotpr07 NUMERIC(12, 2),
    eatotco07 NUMERIC(12, 2),
    eacanti08 NUMERIC(12, 2),
    eatotpr08 NUMERIC(12, 2),
    eatotco08 NUMERIC(12, 2),
    eacanti09 NUMERIC(12, 2),
    eatotpr09 NUMERIC(12, 2),
    eatotco09 NUMERIC(12, 2),
    eacanti10 NUMERIC(12, 2),
    eatotpr10 NUMERIC(12, 2),
    eatotco10 NUMERIC(12, 2),
    eacanti11 NUMERIC(12, 2),
    eatotpr11 NUMERIC(12, 2),
    eatotco11 NUMERIC(12, 2),
    PRIMARY KEY (eaconsest, eadescri, eaarticul),
    FOREIGN KEY(eaconsest) REFERENCES estestve (evconsecu)
);

CREATE TABLE esdinven (
    "INCONSINV" VARCHAR(7) NOT NULL,
    "INFECHHOR" TIMESTAMP WITH TIME ZONE NOT NULL,
    "INARTICUL" VARCHAR(20) NOT NULL,
    "ININVEA" NUMERIC(10, 3),
    "ININVEB" NUMERIC(10, 3),
    "ININVEC" NUMERIC(10, 3),
    "ININVED" NUMERIC(10, 3),
    "INCOSTINA" NUMERIC(10, 2),
    "INCOSTINB" NUMERIC(10, 2),
    "INCOSTINC" NUMERIC(10, 2),
    "INCOSTIND" NUMERIC(10, 2),
    "INRESULTA" VARCHAR(1),
    "INESTADO" BOOLEAN DEFAULT false NOT NULL,
    "INOBSERVA" TEXT,
    "INCANTIDA" NUMERIC(10, 2),
    "INFECHCOM" DATE,
    "INDESCRI" VARCHAR(150),
    PRIMARY KEY ("INCONSINV", "INFECHHOR", "INARTICUL"),
    FOREIGN KEY("INCONSINV") REFERENCES estinven ("INCONSECU")
);

CREATE TABLE usuarios_perfilusuario (
    id BIGSERIAL NOT NULL,
    user_id INTEGER NOT NULL,
    cusclave VARCHAR(6) NOT NULL,
    cunivusu_id VARCHAR(2),
    custelef VARCHAR(20),
    cusactivo BOOLEAN NOT NULL,
    cusfecult TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (id),
    UNIQUE (user_id),
    FOREIGN KEY(user_id) REFERENCES auth_user (id),
    UNIQUE (cusclave),
    FOREIGN KEY(cunivusu_id) REFERENCES escnivus (cnuclave)
);

CREATE TABLE esdartal (
    id BIGSERIAL NOT NULL,
    aaalmacen VARCHAR(1) NOT NULL,
    aaarticul VARCHAR(20) NOT NULL,
    aacostpro NUMERIC(11, 3) DEFAULT 1 NOT NULL,
    aaulticos NUMERIC(11, 3) DEFAULT 1 NOT NULL,
    aatriger BOOLEAN DEFAULT true NOT NULL,
    aaultidoc VARCHAR(15) DEFAULT '' NOT NULL,
    aainditie NUMERIC(6, 3) DEFAULT 1 NOT NULL,
    aainventa NUMERIC(12, 2),
    aaestock NUMERIC(8, 2),
    aasituaci BOOLEAN DEFAULT true NOT NULL,
    aacancomc NUMERIC(12, 2),
    aacancoms NUMERIC(12, 2),
    aacanvenc NUMERIC(12, 2),
    aacanvens NUMERIC(12, 2),
    aacostfle NUMERIC(12, 2),
    aaproceso BOOLEAN,
    aautilida NUMERIC(14, 2),
    aaperdida NUMERIC(14, 2),
    aaactivo BOOLEAN,
    aaubicaci VARCHAR(20),
    aaprecio1 NUMERIC(10, 2),
    aaprecio2 NUMERIC(10, 2),
    aaprecio3 NUMERIC(10, 2),
    aaprecio4 NUMERIC(10, 2),
    aaprecio5 NUMERIC(10, 2),
    aaprecio6 NUMERIC(10, 2),
    aaprecio7 NUMERIC(10, 2),
    aaprecio8 NUMERIC(10, 2),
    aaprecio9 NUMERIC(10, 2),
    aapreci10 NUMERIC(10, 2),
    aagananc1 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aagananc2 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aagananc3 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aagananc4 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aagananc5 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aagananc6 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aagananc7 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aagananc8 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aagananc9 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aaganan10 NUMERIC(10, 3) DEFAULT 1.001 NOT NULL,
    aaescala1 NUMERIC(13, 3),
    aaescala2 NUMERIC(13, 3),
    aaescala3 NUMERIC(13, 3),
    aaescala4 NUMERIC(13, 3),
    aaescala5 NUMERIC(13, 3),
    aaescala6 NUMERIC(13, 3),
    aaescala7 NUMERIC(13, 3),
    aaescala8 NUMERIC(13, 3),
    aaescala9 NUMERIC(13, 3),
    aaescal10 NUMERIC(13, 3),
    aamonpre1 NUMERIC(8, 3),
    aamonpre2 NUMERIC(8, 3),
    aamonpre3 NUMERIC(8, 3),
    aamonpre4 NUMERIC(8, 3),
    aamonpre5 NUMERIC(8, 3),
    aamonpre6 NUMERIC(8, 3),
    aamonpre7 NUMERIC(8, 3),
    aamonpre8 NUMERIC(8, 3),
    aamonpre9 NUMERIC(8, 3),
    aamonpr10 NUMERIC(8, 3),
    aaobserva TEXT,
    aaindiexp NUMERIC(6, 3) DEFAULT 1 NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (aaalmacen, aaarticul),
    FOREIGN KEY(aaarticul) REFERENCES escartic (carclave)
);

CREATE TABLE esdtarpe (
    id BIGSERIAL NOT NULL,
    tpconstar_id VARCHAR(3) NOT NULL,
    tpconsniv_id VARCHAR(2) NOT NULL,
    tpconsusu_id VARCHAR(6) NOT NULL,
    tppermiso BOOLEAN NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (tpconstar_id, tpconsniv_id, tpconsusu_id),
    FOREIGN KEY(tpconstar_id) REFERENCES esctarea (ctaclave),
    FOREIGN KEY(tpconsniv_id) REFERENCES escnivus (cnuclave),
    FOREIGN KEY(tpconsusu_id) REFERENCES escusuar (cusclave)
);
