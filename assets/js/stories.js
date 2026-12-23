/*
 * The UN-Wrapped 2026 · Derepente
 * ------------------------------------------------------------------
 * Configuración central: copies, duraciones, temas de color,
 * recursos gráficos y animaciones de cada story.
 * app.js no contiene textos.
 *
 * Copies: storyboard "Derepente_X-Mas_2026_Un-Wrapped_Storyboard_ok.pdf"
 * (versión definitiva). No modificar sin aprobación.
 *
 * Dirección de arte: la del HTML de referencia (naranja Derepente, azul cielo,
 * ámbar, lima y lila; ilustraciones en acuarela y pixel), llevada al universo
 * Derepente: tinta azul de marca, naranja de marca, logotipo oficial,
 * el punto como firma y Neue Montreal.
 *
 * Duraciones en ms. La portada (02) y el cierre (14) no tienen duración.
 * Animaciones: data-m="<tipo>" + --d (retardo en ms). Tipos en styles.css.
 * Efectos con lógica (contadores, "se olvida", misterio): campo fx.
 */
(function () {
  'use strict';

  var SITE = {
    url: 'https://derepentexmas.com/',          // confirmar dominio (también en index.html)
    title: 'The UN-Wrapped 2026',
    shareText: 'Descubre tu UN-Wrapped 2026.'   // texto de la tarjeta de WhatsApp (pantalla 01)
  };

  // Paleta: colores de marca Derepente + colores del HTML de referencia.
  var COLORS = {
    navy: '#151D2D', orange: '#FF553C',               // Derepente
    lime: '#AAEA20', sky: '#89C4FB', amber: '#FFAE00', lilac: '#89A6FB'  // referencia
  };

  var AUDIO = { src: null, volume: 0.6, fadeOutMs: 1800 }; // sin música aprobada

  var IMG = 'assets/images/';
  var VER = '?v=15';   // versión de publicación de las imágenes: debe coincidir con el ?v= de index.html y styles.css

  /* ---------- helpers de plantilla ---------- */
  // Línea con máscara: el texto sube dentro de su línea.
  function line(text, d, cls) {
    return '<span class="ln' + (cls ? ' ' + cls : '') + '"><span data-m="line" style="--d:' + d + 'ms">' + text + '</span></span>';
  }
  function el(tag, cls, m, d, inner, extra) {
    return '<' + tag + ' class="' + cls + '" data-m="' + m + '" style="--d:' + d + 'ms' + (extra ? ';' + extra : '') + '">' + inner + '</' + tag + '>';
  }
  // Ilustración (decorativa). idle = bucle suave en reposo: bob | wig | rot | peek
  function obj(file, cls, m, d, idle) {
    return '<span class="deco ' + cls + '" data-m="' + m + '" style="--d:' + d + 'ms" aria-hidden="true"><img class="' + (idle || '') + '" src="' + IMG + file + VER + '" alt="" decoding="async" draggable="false"></span>';
  }
  // El punto Derepente: aparece con un "pop" al final de la frase.
  function pt(d) { return '<i class="pt" data-m="dot" style="--d:' + d + 'ms">.</i>'; }
  // Naming: «The UN-» + lettering original «Wrapped» como una sola composición (assets/js/art.js).
  var ART = window.UNWRAPPED_ART || { nm: {}, pix: {} };
  function naming(cls, d) {
    return '<span class="wrapped ' + cls + '" data-m="brush" style="--d:' + d + 'ms">' +
      '<svg class="naming-svg" viewBox="23.6 28.3 251.3 144.1" width="251.3" height="144.1" fill="currentColor" aria-hidden="true" focusable="false">' + ART.nm.the + ART.nm.wr + '</svg></span>';
  }
  // Palabra pixel (SVG de puntos, sin recortes).
  function pix(word, cls, m, d) {
    return '<span class="pix ' + cls + '"' + (m ? ' data-m="' + m + '" style="--d:' + d + 'ms"' : '') + '>' + (ART.pix[word] || '') + '</span>';
  }
  // Cifra: relleno con textura + contorno desplazado. Ambas capas comparten caja (.zero-g).
  function zero(m, d) {
    return '<span class="zero" data-m="' + m + '" style="--d:' + d + 'ms" aria-hidden="true"><span class="zero-g zero-k" data-count>0</span><span class="zero-g zero-f" data-count>0</span></span>';
  }
  // Marcas de recuento dibujadas a mano (4 + 1 cruzada).
  var TALLY = '<svg class="tally" viewBox="0 0 120 70" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" aria-hidden="true"><g filter="url(#chalk)">' +
    '<path pathLength="1" d="M14 8 15 62"/><path pathLength="1" d="M36 7 35 63"/><path pathLength="1" d="M58 9 59 61"/><path pathLength="1" d="M80 6 79 62"/><path pathLength="1" d="M4 50 100 16"/></g></svg>';
  // Subrayado a mano.
  var UNDER = '<svg class="under" viewBox="0 0 300 16" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><g filter="url(#chalk)"><path pathLength="1" d="M3 10C60 4 120 13 180 7S270 9 297 5"/></g></svg>';
  // 365: cifras con textura del KV original. Entran con «stamp» y luego se desvanecen (cuesta recordar).
  function digit(file, d) {
    return '<span class="y365-d" data-m="stamp" style="--d:' + d + 'ms"><img class="y365-f" src="' + IMG + file + '.webp' + VER + '" alt="" decoding="async" draggable="false"></span>';
  }

  var STORIES = [
    /* 02 · Portada */
    {
      id: '02', kind: 'cover', theme: 'orange', duration: null, hint: '',
      label: 'Portada. The UN-Wrapped. Descubre tu lado más wellworking en 2026',
      html:
        obj('star.webp', 'c-star', 'fromR', 250, 'bob') +
        '<div class="body body--cover">' +
          '<h1 class="naming">' + naming('wrapped--cover', 200) +
          '<span class="sr">The UN-Wrapped 2026</span></h1>' +
          '<p class="lead" data-m="rise" style="--d:950ms">Descubre tu lado más <span class="pix-word">' + pix('wellworking', 'pixw', 'pix', 1250) + '<span class="sr">wellworking</span></span> en <b>2026</b></p>' +
          '<button type="button" class="btn btn--go" id="startBtn" data-m="pop" style="--d:1500ms" data-nonav><span>Empezar</span></button>' +
        '</div>' +
        obj('scrib.webp', 'c-scrib', 'wipe', 1700)
    },
    /* 03 */
    {
      id: '03', theme: 'sky', duration: 4500, hint: 'Toca aquí para seguir',
      label: 'Solo tú sabes lo que has currado este año…',
      html:
        obj('clock.webp', 's03-clock', 'pop', 150, 'wig') +
        obj('arrowTop.webp', 's03-arrow', 'wipe', 600) +
        '<div class="body body--mid">' +
          '<p class="h1">' + line('Solo tú sabes', 300) + line('lo que has', 420) + line('currado este año…', 540) + '</p>' +
        '</div>' +
        obj('arrowA.webp', 's03-arrowA', 'wipe', 1300) + obj('arrowB.webp', 's03-arrowB', 'wipe', 1600)
    },
    /* 04 */
    {
      id: '04', theme: 'amber', duration: 6500, hint: 'Toca aquí para seguir',
      label: 'Pero también hay cosas que no has hecho. Y sí, hemos llevado la cuenta.',
      html:
        obj('p9scrL.webp', 's04-scr', 'wipeD', 150) +
        '<div class="body body--mid">' +
          '<p class="h1">' + line('Pero también hay', 150) + line('cosas que no has', 270) + line('hecho' + pt(1000), 390) + '</p>' +
          '<p class="sub" data-m="rise" style="--d:2500ms">Y sí, hemos llevado la cuenta.</p>' +
          '<span class="tally-wrap" data-m="draw" style="--d:3100ms" aria-hidden="true">' + TALLY + '</span>' +
        '</div>' +
        obj('p9star.webp', 's04-star', 'spin', 1600, 'wig')
    },
    /* 05 */
    {
      id: '05', theme: 'lime', duration: 6000, hint: 'Toca aquí para seguir',
      label: 'Aquí tienes tu UN-Wrapped 2026. Datos de dudoso valor científico. Intenciones 100% reales.',
      html:
        '<div class="body body--present">' +
          el('p', 'kicker kicker--present', 'fade', 100, 'aquí tienes tu') +
          '<h2 class="naming naming--present">' + naming('wrapped--present', 500) +
          pix('2026.', 'naming-year pix-year', 'stamp', 1350) +
          '<span class="sr">The UN-Wrapped 2026.</span></h2>' +
          '<p class="disclaimer">' + line('Datos de dudoso valor científico', 2000) +
            '<span class="ln"><span data-m="line" style="--d:2350ms"><b>Intenciones 100% reales</b></span></span>' +
            '<span class="under-wrap" data-m="draw" style="--d:2900ms">' + UNDER + '</span></p>' +
        '</div>' +
        obj('scrib.webp', 's05-scr', 'wipe', 2200)
    },
    /* 06 · contador de domingos: 52 → 0 (mecánica de la demo aprobada) */
    {
      id: '06', theme: 'lilac', duration: 6500, hint: 'Toca aquí para seguir',
      label: '0 domingos en los que has pensado en nosotros. No sabes cuánto nos alegramos.',
      fx: { counter: { from: 52, start: 350, dur: 1700, dots: true } },
      html:
        '<div class="body body--stat">' +
          '<div class="stat-head">' + zero('pop', 100) + '<span class="dots52" aria-hidden="true">' + new Array(53).join('<i></i>') + '</span></div>' +
          '<p class="stat"><span class="sr">0 </span>' + line('<b>domingos</b> en los', 900) + line('que has pensado', 1020) + line('en nosotros' + pt(1700), 1140) + '</p>' +
          el('p', 'punch', 'rise', 3400, '_no sabes cuánto nos alegramos.') +
        '</div>' +
        obj('p8starL.webp', 's06-star', 'fromL', 2000, 'bob')
    },
    /* 07 · el cero cae y rebota */
    {
      id: '07', theme: 'sky', duration: 7500, hint: 'Toca aquí para seguir',
      label: '0 ocasiones en las que has dudado de que esa cojocampaña saliera bien. De nada.',
      html:
        obj('p9scrR.webp', 's07-scr', 'wipeD', 1300) +
        '<div class="body body--stat">' +
          '<div class="stat-head">' + zero('bounce', 100) + '</div>' +
          '<p class="stat"><span class="sr">0 </span>' + line('ocasiones en las que', 900) + line('has dudado de que', 1020) + line('esa cojocampaña', 1140) + line('saliera bien' + pt(1900), 1260) + '</p>' +
          el('p', 'punch', 'pop', 4200, '_de nada.') +
        '</div>' +
        obj('target.webp', 's07-target', 'roll', 1500, 'wig')
    },
    /* 08 · contador de reuniones: 247 → 0 (cifra de la demo aprobada) */
    {
      id: '08', theme: 'amber', duration: 8000, hint: 'Toca aquí para seguir',
      label: '0 reuniones por Teams para explicarle al becario tu brand essence. Aún se veían corbatas, y ya estábamos por ahí.',
      fx: { counter: { from: 247, start: 300, dur: 2000 } },
      html:
        '<div class="body body--stat">' +
          '<div class="stat-head">' + zero('pop', 100) + '</div>' +
          '<p class="stat"><span class="sr">0 </span>' + line('reuniones por Teams', 900) + line('para explicarle al becario', 1020) + line('tu brand essence' + pt(1800), 1140) + '</p>' +
          el('p', 'punch punch--w', 'rise', 4200, '_aún se veían corbatas, y ya estábamos por ahí.') +
        '</div>' +
        obj('cal.webp', 's08-cal', 'swing', 1400) + obj('calo.webp', 's08-calo', 'fade', 1800)
    },
    /* 09 · Profile: más aire y jerarquía. Encabezado → ilustración → «De manual.» (protagonista, subrayado a tiza)
       → descripción en dos bloques → lema en su cajetín → remate. Mismo lenguaje de animación de la v3. */
    {
      id: '09', theme: 'orange', duration: 18000, hint: 'Toca aquí para seguir',
      label: 'Your UN-Wrapped profile. De manual.',
      html:
        '<div class="body body--profile">' +
          '<p class="profile-title">' + line('your <b>UN-Wrapped</b> profile', 100) + '</p>' +
          '<div class="myst" data-m="pop" style="--d:300ms" aria-hidden="true"><img src="' + IMG + 'pers5.webp' + VER + '" alt="" decoding="async"><span class="myst-cover"><b></b><i></i><i></i><i></i></span></div>' +
          '<p class="profile-name" data-m="stamp" style="--d:1200ms">De manual' + pt(1550) + '</p>' +
          '<span class="under-wrap under-name" data-m="draw" style="--d:1650ms">' + UNDER + '</span>' +
          el('p', 'profile-desc', 'rise', 2000, '<span>Quieres grandes ideas, campañas que generen impacto y resultados que se\u00a0noten.</span> <span>Y también comer a\u00a0tu\u00a0hora, disfrutar de tus fines de\u00a0semana y tener vida después del\u00a0trabajo.</span>') +
          '<p class="profile-motto" data-m="rise" style="--d:5500ms"><b class="motto-k">Tu lema:</b><span class="motto-box">Que todo salga bien. Que nadie salga\u00a0tarde.</span></p>' +
          '<p class="profile-end" data-m="pop" style="--d:7500ms">Lo normal, vamos.</p>' +
        '</div>'
    },
    /* 10 · la frase del año, en pixel como en la referencia.
       Dos líneas, cada una en su caja; el punto va pegado a «ello», sobre su línea base. */
    {
      id: '10', theme: 'lime', duration: 5000, hint: 'Toca aquí para seguir',
      label: 'Tu frase más escuchada: Cuenta con ello.',
      html:
        obj('p9scrL.webp', 's10-scrL', 'wipeD', 150) +
        '<div class="body body--mid body--quote">' +
          el('p', 'kicker-s', 'down', 200, 'tu frase <b>más escuchada</b>') +
          '<p class="quote">' +
            '<span class="qbox" data-m="wipe" style="--d:550ms">' + pix('Cuenta', 'qline q1', 'pix', 800) + '</span>' +
            '<span class="qbox" data-m="wipe" style="--d:700ms">' + pix('con ello', 'qline q2', 'pix', 1100) + '<i class="qdot" data-m="dot" style="--d:1950ms"></i></span>' +
            '<span class="sr">Cuenta con ello.</span></p>' +
        '</div>' +
        obj('p9scrR.webp', 's10-scrR', 'wipeD', 1300)
    },
    /* 11 */
    {
      id: '11', theme: 'lilac', duration: 5000, hint: 'Toca aquí para seguir',
      label: 'Es difícil recordar todo lo que has hecho en un año.',
      html:
        obj('p8scrTop.webp', 's11-scr', 'wipe', 200) +
        '<div class="body body--mid">' +
          '<p class="h1 calm">' + line('Es difícil recordar', 200) + line('todo lo que has', 380) + line('hecho en un año' + pt(1300), 560) + '</p>' +
          '<span class="y365" aria-hidden="true">' + digit('y3', 1400) + digit('y6', 1560) + digit('y5', 1720) + '</span>' +
        '</div>' +
        obj('p8starL.webp', 's11-star', 'fromL', 1100, 'bob')
    },
    /* 12 · seis líneas de lectura; la casilla tachada (recurso del KV) cierra la idea */
    {
      id: '12', theme: 'sky', duration: 5500, hint: 'Toca aquí para seguir',
      label: 'De lo que no tenías que hacer, ni siquiera necesitas acordarte.',
      html:
        obj('xbox.webp', 's12-xbox', 'pop', 1500, 'wig') +
        '<div class="body body--mid">' +
          '<p class="h1 h1--stack">' + line('De lo que', 200) + line('no tenías', 300) + line('que hacer,', 400) + line('ni siquiera', 500) + line('necesitas', 600) + line('acordarte' + pt(1400), 700) + '</p>' +
        '</div>' +
        obj('line.webp', 's12-line', 'wipeD', 1200)
    },
    /* 13 */
    {
      id: '13', theme: 'amber', duration: 4000, hint: 'Toca aquí para seguir',
      label: 'Para eso ya estamos nosotros.',
      html:
        obj('net.webp', 's13-net', 'wipe', 700) +
        '<div class="body body--mid">' +
          '<p class="h1 h1--xl">' + line('Para eso', 200) + line('ya estamos', 380) + line('nosotros' + pt(1000), 560) + '</p>' +
          '<span class="under-wrap under-xl" data-m="draw" style="--d:1100ms">' + UNDER + '</span>' +
        '</div>'
    },
    /* 14 · cierre: la calma */
    {
      id: '14', kind: 'final', theme: 'orange', duration: null, hint: '',
      label: 'Feliz Tranquilidad. Y wellworking 2027.',
      html:
        obj('scrib.webp', 's14-scrib', 'wipe', 400) + obj('star.webp', 's14-star', 'peek', 1900, 'sway') +
        '<div class="body body--final">' +
          '<h2 class="final">' + line('Feliz', 300) + line('Tranquilidad' + pt(1300), 550) + '</h2>' +
          el('p', 'final-sub', 'fade', 1500, 'Y wellworking <b>2027</b>') +
          '<div class="final-actions" data-m="rise" style="--d:2000ms">' +
            '<button type="button" class="btn btn--ghost" id="replayBtn" data-nonav>Volver a verlo</button>' +
            '<button type="button" class="btn btn--solid" id="shareBtn" data-nonav>Compartir</button>' +
          '</div>' +
        '</div>'
    }
  ];

  window.UNWRAPPED = { SITE: SITE, COLORS: COLORS, AUDIO: AUDIO, STORIES: STORIES };
})();
