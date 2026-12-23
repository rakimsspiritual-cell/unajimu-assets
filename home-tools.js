/* Unajimu: homepage-only tools, split out of the main script for faster article pages (2026-11-05) */
$(function(){
if($("#mhkGrid").length){
    try{
      var feedUrl = "/feeds/posts/default?alt=json-in-script&max-results=30&orderby=published";
      var cb = "mhkCallback_" + Date.now();
      window[cb] = function(data){
        try{
          var entries = (data && data.feed && data.feed.entry) || [];
          /* 2026-11-08: show only the current daily reading; older "Nyota Yako Leo" posts are left out of Recent Articles */
          (function(){ var isD=function(e){ return /^\s*Nyota Yako Leo/i.test((e.title&&e.title.$t)||""); }; var d=entries.filter(isD), o=entries.filter(function(e){ return !isD(e); }); var keep=[]; if(d.length){ var age=Date.now()-new Date(d[0].published.$t).getTime(); if(age<30*3600000) keep.push(d[0]); } entries=keep.concat(o).slice(0,8); })();
          if(!entries.length){
            $("#mhkGrid").html('<div class="mhk-empty">Hakuna makala za hivi karibuni</div>');
            return;
          }
          var html = "";
          entries.forEach(function(e){
            var title = (e.title && e.title.$t) || "Makala";
            /* Get the alternate URL */
            var url = "#";
            if(e.link){
              for(var j=0; j<e.link.length; j++){
                if(e.link[j].rel === "alternate"){ url = e.link[j].href; break; }
              }
            }
            /* Format date in Swahili */
            var dateStr = "";
            if(e.published && e.published.$t){
              var d = new Date(e.published.$t);
              var months = ["Januari","Februari","Machi","Aprili","Mei","Juni","Julai","Agosti","Septemba","Oktoba","Novemba","Desemba"];
              dateStr = d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
            }
            /* Labels — take up to 2 */
            var labels = (e.category || []).map(function(c){ return c.term; }).slice(0,2);
            /* Thumbnail extraction — try every possible source */
            var thumb = "";
            /* 1. Blogger auto-thumbnail (small) — upgrade to larger size */
            if(e.media$thumbnail && e.media$thumbnail.url){
              thumb = e.media$thumbnail.url
                .replace(/\/s72(?:-c)?\//, "/s640/")
                .replace(/\/w72-h72-p-k-no-nu\//, "/w640-h400/")
                .replace(/\/s\d+(-c)?\//, "/s640/")
                .replace(/=s\d+(-c)?(\?|$)/, "=s640$2");
            }
            /* 2. First <img> in the content body */
            if(!thumb){
              var contentTxt = (e.content && e.content.$t) || (e.summary && e.summary.$t) || "";
              var m = contentTxt.match(/<img[^>]+src=["\x27]([^"\x27]+)["\x27]/i);
              if(m) thumb = m[1];
            }
            /* 3. Look for blogger.googleusercontent or bp.blogspot images */
            if(!thumb){
              var contentTxt2 = (e.content && e.content.$t) || "";
              var m2 = contentTxt2.match(/(https?:\/\/[^"\x27\s]*(?:blogger\.googleusercontent|bp\.blogspot|images\.unsplash|cdn\.pixabay|picsum\.photos)[^"\x27\s]*\.(?:jpg|jpeg|png|webp)[^"\x27\s]*)/i);
              if(m2) thumb = m2[1];
            }
            /* 4. Deterministic fallback — pick a cosmic-themed image based on title hash so
                  each post gets a stable, unique fallback even with no images in content */
            if(!thumb){
              var fallbackPool = [
                "https://images.unsplash.com/photo-1502635385003-ee1e6a1a742d?w=800&q=80&auto=format&fit=crop",
                "https://images.unsplash.com/photo-1518568814500-bf0f8d125f46?w=800&q=80&auto=format&fit=crop",
                "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=800&q=80&auto=format&fit=crop",
                "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=80&auto=format&fit=crop",
                "https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?w=800&q=80&auto=format&fit=crop",
                "https://images.unsplash.com/photo-1455218873509-8097305ee378?w=800&q=80&auto=format&fit=crop",
                "https://images.unsplash.com/photo-1494774157365-9e04c6720e47?w=800&q=80&auto=format&fit=crop",
                "https://images.unsplash.com/photo-1502989642968-94fbdc9eace4?w=800&q=80&auto=format&fit=crop"
              ];
              var h = 0;
              for(var k=0;k<title.length;k++){ h = (h*31 + title.charCodeAt(k)) >>> 0; }
              thumb = fallbackPool[h % fallbackPool.length];
            }
            /* UJ PERF: cards are ~250px wide; ask for 480px images instead of 1200-1600px */
            if(/images\.unsplash\.com/.test(thumb)) thumb = thumb.split("?")[0] + "?w=480&q=70&auto=format&fit=crop";
            thumb = thumb.replace(/\/s\d{3,4}(-c)?\//, "/w480/").replace(/=s\d{3,4}(-c)?$/, "=w480");
            var thumbHTML = '<img alt="'+title.replace(/"/g,"&quot;").replace(/</g,"&lt;")+'" loading="lazy" src="'+thumb+'" onerror="this.style.opacity=0.3"/>';
            var labelsHTML = labels.map(function(l){return '<span>'+l+'</span>';}).join('');
            html +=
              '<a class="mhk-card" href="'+url+'">' +
                '<div class="mhk-thumb">'+thumbHTML+'</div>' +
                '<div class="mhk-body">' +
                  '<div class="mhk-labels">'+labelsHTML+'</div>' +
                  '<h3>'+title+'</h3>' +
                  (dateStr ? '<div class="mhk-date">'+dateStr+'</div>' : '') +
                '</div>' +
              '</a>';
          });
          $("#mhkGrid").html(html);
        } catch(err){
          if(window.console) console.warn("mhk render error:", err);
          $("#mhkGrid").html('<div class="mhk-empty">Imeshindwa kupakia makala</div>');
        }
        try{ delete window[cb]; }catch(_){}
      };
      var s = document.createElement("script");
      s.src = feedUrl + "&callback=" + cb;
      s.async = true;
      s.onerror = function(){
        $("#mhkGrid").html('<div class="mhk-empty">Imeshindwa kupakia makala</div>');
      };
      document.body.appendChild(s);
    } catch(e){ if(window.console) console.warn("mhk init error:", e); }
  }

try{
  if(document.body.classList.contains("home") && $("#hpTabs").length){
    var HP_TABS=[
      {key:"nyota",emoji:"🌟",label:"Nyota Yako",ids:["chati-yako","mtawala-chati","avatar-roho","safari-nafsi","hifadhi-horoscope","sayari-saba","watu-maarufu","tamko-leo"]},
      {key:"mahusiano",emoji:"💕",label:"Mahusiano",ids:["mwenzi-roho","nyumba-mahusiano","karma-mahusiano","wakati-mahusiano","urafiki","kabila-roho"]},
      {key:"utabiri",emoji:"🔮",label:"Utabiri",ids:["tarot-siku","kadi-tarot","mawe-rune","pendulum-roho","sauti-malaika","nambari-malaika","tafsiri-ndoto","uliza-nyota","ishara-zangu","bao-ndoto","iching-oracle"]},
      {key:"tafakari",emoji:"🧘",label:"Tafakari",ids:["tafakari-mantra","daftari-tafakari","chakra-tafakari","chakra-crystal","chakra-zangu","yoga-leo","frikuensi-uponyaji","kundalini-yangu","mwito-roho","mwito-nafsi","kazi-kivuli","maua-bach"]},
      {key:"mwezi",emoji:"🌙",label:"Mwezi & Sayari",ids:["kalenda-mwezi","awamu-mwezi","ritual-mwezi","mwezi-binafsi","kupatwa","mwendo-sayari","ratiba-mwezi"]},
      {key:"nafsi",emoji:"📊",label:"Hesabu za Nafsi",ids:["numerologia","numerolojia-maisha","doshas-ayurveda","mngao-aura","mnyama-roho","umri-roho","maisha-zamani","mfano-roho","dharma-yangu","karma-yangu","nakshatra-yangu","mzunguko-kichina"]},
      {key:"zawadi",emoji:"🎁",label:"Zawadi & Ibada",ids:["ritual-kuzaliwa","maua-roho","mawe-yako","bao-crystal","shukrani","hisia-zangu","tafakari-yangu","ukuta-maombi","mfuatiliaji"]}
    ];

    /* Tag each widget section with its category */
    var tabCounts={};
    HP_TABS.forEach(function(tab){
      tabCounts[tab.key]=0;
      tab.ids.forEach(function(id){
        var $sec=$("#"+id);
        if($sec.length){
          $sec.attr("data-tab-cat",tab.key);
          tabCounts[tab.key]++;
        }
      });
    });

    /* Build tab nav HTML */
    var tabHtml="";
    HP_TABS.forEach(function(tab,i){
      if(tabCounts[tab.key]===0) return;
      tabHtml+='<button type="button" class="hp-tab'+(i===0?" active":"")+'" data-cat="'+tab.key+'" aria-pressed="'+(i===0?"true":"false")+'">'+
        '<span class="hp-tab-emoji" aria-hidden="true">'+tab.emoji+'</span>'+
        '<span class="hp-tab-label">'+tab.label+'</span>'+
        '<span class="hp-tab-count">'+tabCounts[tab.key]+'</span>'+
      '</button>';
    });
    $("#hpTabsScroll").html(tabHtml);

    /* Hide all categorized widgets, show only the first tab's widgets */
    $("[data-tab-cat]").hide();
    $('[data-tab-cat="'+HP_TABS[0].key+'"]').show();

    /* Tab click handler */
    $("#hpTabs").on("click",".hp-tab",function(){
      var cat=$(this).data("cat");
      if($(this).hasClass("active")) return;
      $(".hp-tab").removeClass("active").attr("aria-pressed","false");
      $(this).addClass("active").attr("aria-pressed","true");
      var $active=$('[data-tab-cat="'+cat+'"]');
      $("[data-tab-cat]").hide();
      $active.css({opacity:0,display:"block"}).each(function(i){
        var $el=$(this);
        setTimeout(function(){ $el.animate({opacity:1},250); },i*30);
      });
      /* Smooth-scroll to tab bar so user lands at the top of their new view */
      var tabTop=$("#hpTabs").offset().top-10;
      if($(window).scrollTop()>tabTop+50){
        $("html,body").animate({scrollTop:tabTop},380);
      }
    });

    /* === Live search inside the tab bar === */
    /* Build a searchable index of every widget section */
    var SEARCH_INDEX=[];
    $("[data-tab-cat]").each(function(){
      var $sec=$(this);
      var eyebrow=$.trim($sec.find(".eyebrow:first").text());
      var heading=$.trim($sec.find("h2:first").text());
      var sub=$.trim($sec.find("h2:first").nextAll("p").first().text()).slice(0,260);
      var id=$sec.attr("id")||"";
      var cat=$sec.attr("data-tab-cat");
      /* Lowercase blob for matching */
      var blob=(id+" "+eyebrow+" "+heading+" "+sub+" "+cat).toLowerCase();
      SEARCH_INDEX.push({el:this,blob:blob});
    });

    function normalize(s){ return (s||"").toLowerCase().replace(/[^\w\s]/g," ").replace(/\s+/g," ").trim(); }
    function tokenize(s){ return normalize(s).split(" ").filter(function(t){ return t.length>=2; }); }

    var $hpTabs=$("#hpTabs"), $search=$("#hpSearch"), $clear=$("#hpSearchClear"), $meta=$("#hpSearchMeta"), $wrap=$(".hp-search-wrap");
    var activeTabKey=HP_TABS[0].key;

    function runSearch(q){
      var tokens=tokenize(q);
      if(tokens.length===0){
        /* Exit search mode → restore active tab view */
        $wrap.removeClass("has-text");
        $hpTabs.removeClass("searching");
        $meta.removeClass("show").empty();
        $("[data-tab-cat]").removeClass("hp-search-match hp-search-hidden");
        $("[data-tab-cat]").hide();
        $('[data-tab-cat="'+activeTabKey+'"]').show();
        return;
      }
      $wrap.addClass("has-text");
      $hpTabs.addClass("searching");
      var matches=0, firstMatch=null;
      SEARCH_INDEX.forEach(function(entry){
        var ok=tokens.every(function(t){ return entry.blob.indexOf(t)!==-1; });
        if(ok){
          entry.el.classList.remove("hp-search-hidden");
          entry.el.classList.add("hp-search-match");
          matches++;
          if(!firstMatch) firstMatch=entry.el;
        } else {
          entry.el.classList.remove("hp-search-match");
          entry.el.classList.add("hp-search-hidden");
        }
      });
      var msg;
      if(matches===0){
        msg='Hakuna zana zilizopatikana kwa <b>"'+$("<div/>").text(q).html()+'"</b>.';
      } else {
        msg='<b>'+matches+'</b> zana '+(matches===1?'imepatikana':'zimepatikana')+' kwa <b>"'+$("<div/>").text(q).html()+'"</b>'+
            ' <button class="hp-meta-reset" id="hpMetaReset" type="button">Funga \u{2715}</button>';
      }
      $meta.html(msg).addClass("show");
      if(firstMatch){
        var top=$(firstMatch).offset().top-$hpTabs.outerHeight()-20;
        if(top<$(window).scrollTop()-50 || top>$(window).scrollTop()+$(window).innerHeight()/2){
          /* Only scroll if first match isn't already comfortably in view */
        }
      }
    }

    var searchTimer;
    $search.on("input",function(){
      var v=$(this).val();
      clearTimeout(searchTimer);
      searchTimer=setTimeout(function(){ runSearch(v); },120);
    });
    $clear.on("click",function(){ $search.val("").trigger("input").focus(); });
    $meta.on("click","#hpMetaReset",function(){ $search.val("").trigger("input"); });

    /* Update activeTabKey when user clicks a tab */
    $hpTabs.on("click",".hp-tab",function(){ activeTabKey=$(this).data("cat"); });

    /* === Auto-activate the right tab when scrolling to a hidden widget via hash link === */
    function activateTabForHash(hash){
      if(!hash || hash==="#") return;
      var id=hash.replace(/^#/,"");
      var $target=$("#"+id);
      if(!$target.length) return;
      var cat=$target.attr("data-tab-cat");
      if(cat && cat!==activeTabKey){
        /* Trigger the tab click which handles show/hide */
        $('.hp-tab[data-cat="'+cat+'"]').trigger("click");
      }
      /* Then scroll smoothly to the target */
      setTimeout(function(){
        var top=$target.offset().top-$hpTabs.outerHeight()-20;
        $("html,body").animate({scrollTop:Math.max(0,top)},420);
      },cat && cat!==activeTabKey?320:50);
    }

    /* On page load: handle hash in URL */
    if(window.location.hash){
      setTimeout(function(){ activateTabForHash(window.location.hash); },200);
    }
    /* On any anchor click pointing to a widget section, intercept */
    $(document).on("click",'a[href^="#"], a[href*="unajimu.com/#"], a[href*="/#"]',function(e){
      var href=$(this).attr("href")||"";
      var hash=href.indexOf("#")>=0?href.substring(href.indexOf("#")):"";
      if(!hash || hash==="#") return;
      var id=hash.replace(/^#/,"");
      var $target=$("#"+id);
      if($target.length && $target.attr("data-tab-cat")){
        e.preventDefault();
        /* Update browser URL hash without jumping */
        if(history.replaceState) history.replaceState(null,"",hash);
        activateTabForHash(hash);
      }
    });
    /* Hash change (browser back/forward) */
    $(window).on("hashchange",function(){
      activateTabForHash(window.location.hash);
    });

    /* === Keyboard navigation: arrow keys cycle tabs === */
    $hpTabs.on("keydown",".hp-tab",function(e){
      var $tabs=$(".hp-tab");
      var idx=$tabs.index(this);
      if(e.key==="ArrowRight" || e.key==="ArrowDown"){
        e.preventDefault();
        var next=(idx+1)%$tabs.length;
        $tabs.eq(next).focus().trigger("click");
      } else if(e.key==="ArrowLeft" || e.key==="ArrowUp"){
        e.preventDefault();
        var prev=(idx-1+$tabs.length)%$tabs.length;
        $tabs.eq(prev).focus().trigger("click");
      } else if(e.key==="Home"){
        e.preventDefault();
        $tabs.first().focus().trigger("click");
      } else if(e.key==="End"){
        e.preventDefault();
        $tabs.last().focus().trigger("click");
      }
    });

    /* === Tool of the Day — random widget per day, deterministic by date === */
    try{
      var TOD_DESC={
        "chati-yako":{emoji:"🌌",cat:"Chati ya Mzaliwa",sub:"Gundua nyota yako ya Jua, Mwezi, na Inayopanda — picha kamili ya nafsi yako."},
        "mtawala-chati":{emoji:"🪐",cat:"Sayari Mkuu",sub:"Pata sayari inayoongoza chati yako na maana yake kwa maisha yako."},
        "avatar-roho":{emoji:"✨",cat:"Avatar ya Roho",sub:"Picha ya kipekee ya nishati yako — kioo cha nafsi yako."},
        "safari-nafsi":{emoji:"🧭",cat:"Safari ya Nafsi",sub:"Ramani ya umri wako wa kiroho na sura zako za maisha."},
        "hifadhi-horoscope":{emoji:"📚",cat:"Hifadhi ya Horoscope",sub:"Hifadhi safari yako ya kila siku — soma maendeleo yako."},
        "sayari-saba":{emoji:"☀️",cat:"Sayari Saba",sub:"Tazama sayari zilipo leo na jinsi zinavyokuathiri."},
        "watu-maarufu":{emoji:"⭐",cat:"Watu Maarufu",sub:"Watu maarufu wa dunia wanaoshiriki nyota yako."},
        "tamko-leo":{emoji:"💫",cat:"Tamko la Leo",sub:"Maneno ya nguvu ya kusema kwa nyota yako leo."},
        "mwenzi-roho":{emoji:"💞",cat:"Mwenzi wa Roho",sub:"Pima uoanifu wa kina kati yako na mpenzi wako."},
        "karma-mahusiano":{emoji:"♾️",cat:"Karma ya Mahusiano",sub:"Je, mlikuwa pamoja maisha yaliyopita? Chunguza karma yenu."},
        "urafiki":{emoji:"🤝",cat:"Urafiki Kinyota",sub:"Pima uoanifu wa kundi la marafiki au familia."},
        "kabila-roho":{emoji:"🔥",cat:"Soul Tribe",sub:"Tafuta tarehe 3 zinazolingana zaidi na nyota yako."},
        "wakati-mahusiano":{emoji:"💕",cat:"Wakati wa Mahusiano",sub:"Tazama uoanifu wako na kila nyota ya mwaka."},
        "tarot-siku":{emoji:"🃏",cat:"Tarot ya Siku",sub:"Vuta kadi yako ya leo — ujumbe wa nafsi yako."},
        "mawe-rune":{emoji:"🪨",cat:"Mawe ya Rune",sub:"Tupa runes tatu — zamani, sasa, kesho."},
        "pendulum-roho":{emoji:"🔮",cat:"Pendulum ya Roho",sub:"Uliza swali la ndio au hapana — pendulum itakujibu."},
        "sauti-malaika":{emoji:"🔔",cat:"Sauti ya Malaika",sub:"111? 444? Pata ujumbe wa namba unazoiona."},
        "tafsiri-ndoto":{emoji:"💭",cat:"Tafsiri ya Ndoto",sub:"Maana ya kiroho ya ndoto zako za usiku."},
        "uliza-nyota":{emoji:"🌠",cat:"Uliza Nyota",sub:"Uliza swali, pata jibu kutoka kwa nyota."},
        "ishara-zangu":{emoji:"📓",cat:"Daftari la Ishara",sub:"Andika ishara zinazokutokea — pata mfumo."},
        "bao-ndoto":{emoji:"🌙",cat:"Bao la Ndoto",sub:"Hifadhi ndoto yako na ifuatilie hadi itimie."},
        "tafakari-mantra":{emoji:"☮️",cat:"Mantra ya Tafakari",sub:"Saa ya tafakari ya dakika 5 — kubadilisha siku yako."},
        "daftari-tafakari":{emoji:"📝",cat:"Daftari la Tafakari",sub:"Hifadhi safari yako ya tafakari kwa muda mrefu."},
        "chakra-tafakari":{emoji:"🌈",cat:"Tafakari ya Chakra",sub:"Pumua kupitia vitovu saba — kutoka mzizi hadi taji."},
        "yoga-leo":{emoji:"🧘",cat:"Yoga ya Leo",sub:"Pose moja kila siku — kwa nishati ya nyota zako."},
        "frikuensi-uponyaji":{emoji:"🔊",cat:"Frikuensi za Solfeggio",sub:"Sauti tisa takatifu — 174Hz, 432Hz, 528Hz, zaidi."},
        "kundalini-yangu":{emoji:"🐍",cat:"Kundalini",sub:"Fuatilia mwamko wako wa nishati ya kundalini."},
        "mwito-roho":{emoji:"🎼",cat:"Mwito wa Roho",sub:"Mantra ya kibinafsi kwa chakra inayohitaji uponyaji."},
        "mwito-nafsi":{emoji:"🪶",cat:"Mwito wa Nafsi",sub:"Tamko la misheni yako ya maisha haya."},
        "kazi-kivuli":{emoji:"🌑",cat:"Kazi ya Kivuli",sub:"Maswali ya kuvunja vifungo vya zamani."},
        "maua-bach":{emoji:"🌷",cat:"Maua ya Bach",sub:"Dawa ya maua kwa hisia za leo."},
        "kalenda-mwezi":{emoji:"🌕",cat:"Kalenda ya Mwezi",sub:"Mwanga wa mwezi wa leo na ujumbe wake."},
        "awamu-mwezi":{emoji:"🌗",cat:"Awamu za Mwezi",sub:"Mzunguko mzima wa mwezi kwa mwezi huu."},
        "ritual-mwezi":{emoji:"🕯️",cat:"Ritual ya Mwezi",sub:"Ritual yako kwa awamu ya mwezi ya leo."},
        "mwezi-binafsi":{emoji:"🌜",cat:"Mwezi wa Kibinafsi",sub:"Mwezi wa kibinafsi unaorudi kwako kila mwezi."},
        "kupatwa":{emoji:"🌑",cat:"Kalenda ya Kupatwa",sub:"Kupatwa kwa Jua na Mwezi mwaka huu."},
        "mwendo-sayari":{emoji:"🪐",cat:"Mwendo wa Sayari",sub:"Kalenda ya wiki ya mienendo ya sayari muhimu."},
        "ratiba-mwezi":{emoji:"📅",cat:"Ratiba ya Mwezi",sub:"Panga kazi zako kwa awamu sahihi za mwezi."},
        "numerologia":{emoji:"🔢",cat:"Numerolojia",sub:"Pata nambari ya hatima yako kutoka jina lako."},
        "numerolojia-maisha":{emoji:"💎",cat:"Numerolojia ya Maisha",sub:"Nambari tano za nafsi yako — kamili."},
        "doshas-ayurveda":{emoji:"🌿",cat:"Doshas za Ayurveda",sub:"Vata, Pitta, au Kapha? Pima mwili wako."},
        "mngao-aura":{emoji:"🌈",cat:"Mng'ao wa Aura",sub:"Rangi ya nuru yako ya nje na maana yake."},
        "mnyama-roho":{emoji:"🐾",cat:"Mnyama wa Roho",sub:"Tafuta totem yako — mnyama wa kiroho."},
        "umri-roho":{emoji:"👶",cat:"Umri wa Roho",sub:"Je, ni mzee wa kiroho au mtoto wa nafsi?"},
        "maisha-zamani":{emoji:"⏳",cat:"Maisha ya Zamani",sub:"Ishara za maisha yako ya zamani."},
        "mfano-roho":{emoji:"🏛️",cat:"Mfano wa Roho",sub:"Mungu au mfano wa kiroho unaolingana nawe."},
        "dharma-yangu":{emoji:"🌟",cat:"Dharma",sub:"Lengo lako la kiroho na njia yako."},
        "karma-yangu":{emoji:"🔄",cat:"Karma",sub:"Mada za karma katika maisha yako."},
        "ritual-kuzaliwa":{emoji:"🎂",cat:"Ritual ya Siku ya Kuzaliwa",sub:"Sherehe ya kiroho ya mzaliwa wako."},
        "maua-roho":{emoji:"🌸",cat:"Maua ya Roho",sub:"Ua lako la kuzaliwa na siri yake."},
        "mawe-yako":{emoji:"💎",cat:"Mawe ya Bahati",sub:"Jiwe takatifu la nyota yako."},
        "bao-crystal":{emoji:"🔮",cat:"Bao la Crystal",sub:"Tengeneza grid yako ya crystals."},
        "shukrani":{emoji:"🙏",cat:"Shukrani Tatu",sub:"Vitu vitatu rahisi unavyoshukuru leo."},
        "hisia-zangu":{emoji:"💖",cat:"Hisia Zangu",sub:"Fuatilia hisia zako za kila siku."},
        "tafakari-yangu":{emoji:"🌒",cat:"Mwongozo wa Tafakari",sub:"Andika maono yako chini ya mwezi."},
        "ukuta-maombi":{emoji:"🕊️",cat:"Ukuta wa Maombi",sub:"Andika sala yako — jamii ya watu wa imani."},
        "mfuatiliaji":{emoji:"🎯",cat:"Mfuatiliaji wa Ndoto",sub:"Hifadhi malengo yako na ufuatilie hadi yatimie."},
        "nakshatra-yangu":{emoji:"🌌",cat:"Nakshatra ya Vedic",sub:"Nyumba yako ya mwezi kati ya nyota 27 za Vedic India."},
        "mzunguko-kichina":{emoji:"🐲",cat:"Mzunguko wa Kichina",sub:"Mnyama wako wa mwaka na kipengele chako cha kale."},
        "iching-oracle":{emoji:"☯️",cat:"I Ching ya Kale",sub:"Hekima ya miaka 3,000 — tupa sarafu, pata hexagram."}
      };

      var todIds=Object.keys(TOD_DESC).filter(function(id){ return $("#"+id).length>0; });
      if(todIds.length){
        /* Deterministic pick by today's date — same widget all day */
        var today=new Date();
        var doy=Math.floor((today-new Date(today.getFullYear(),0,0))/864e5);
        var pick=todIds[doy%todIds.length];
        var meta=TOD_DESC[pick];
        $("#todEmoji").text(meta.emoji);
        $("#todCat").text(meta.cat);
        $("#todTitle").text(meta.cat);
        $("#todSub").text(meta.sub);
        $("#todBtn").attr("href","#"+pick).on("click",function(e){
          e.preventDefault();
          /* Find which tab the widget belongs to and activate it */
          var $sec=$("#"+pick);
          var cat=$sec.attr("data-tab-cat");
          if(cat){
            $('.hp-tab[data-cat="'+cat+'"]').trigger("click");
          }
          setTimeout(function(){
            var off=$sec.offset();
            if(off) $("html,body").animate({scrollTop:off.top-80},420);
            $sec.css("box-shadow","0 0 0 4px rgba(244,183,64,.45)");
            setTimeout(function(){ $sec.css("box-shadow",""); },1400);
          },280);
        });
      }
    }catch(e){ if(window.console)console.warn("ToD error:",e); }
  }
  }catch(e){ if(window.console)console.warn("Tab system error:",e); }

try{
  if($("#nakshatra-yangu").length){
    /* 27 nakshatras — each spans ~13.33° of the zodiac (360/27).
       We use a moon-longitude approximation: for accuracy we'd need ephemeris,
       but for a daily-life reading the simple birth-date-to-nakshatra mapping works. */
    var NAKSHATRAS=[
      {sym:"✨",sw:"Ashwini",en:"Ashwini",deity:"Ashwini Kumaras",animal:"Farasi",sym2:"\u{1F984}",lord:"Ketu",personality:"Wewe ni mwanzilishi wa kasi. Mpenda kuanza vitu vipya, lakini wakati mwingine huachi mradi kabla ya kukamilisha. Una nguvu ya uponyaji ya asili.",strength:"Ujasiri wa kuanza, kasi ya maamuzi, nguvu ya uponyaji",path:"Kukamilisha kile unachoanza. Polepole ya hekima ndio inayotaka kujifunza."},
      {sym:"✨",sw:"Bharani",en:"Bharani",deity:"Yama",animal:"Tembo",lord:"Venus",personality:"Wewe ni mwana wa mabadiliko. Una uwezo wa kubeba uzito mkubwa wa kihisia. Maisha yako yatakuwa na sura nyingi za kuzaliwa upya.",strength:"Uvumilifu wa kubeba mzigo, ubunifu wa kihisia, uwezo wa mabadiliko makubwa",path:"Kujifunza kuachilia. Kushikilia kunaweza kukufanya mzigo."},
      {sym:"✨",sw:"Krittika",en:"Krittika",deity:"Agni (Moto)",animal:"Mbuzi wa Kike",lord:"Jua",personality:"Una moto wa kweli ndani. Wewe ni mtekelezaji wa hekima — sio mzungumzaji tu. Hupiganaa kwa ukweli bila uoga.",strength:"Ujasiri wa ukweli, nguvu ya kufanya, akili kali",path:"Upole ndio mwalimu wako. Moto unaweza kusafisha, lakini pia unaweza kuchoma."},
      {sym:"✨",sw:"Rohini",en:"Rohini",deity:"Brahma",animal:"Nyoka",lord:"Mwezi",personality:"Wewe ni mzuri kwa nje na kwa ndani. Una uwezo wa kuvuta watu kwa upendo na kuonekana. Sanaa na sherehe ni hazina yako.",strength:"Urembo wa asili, uwezo wa kuvuta wingi, ubunifu",path:"Kujikumbusha kuwa urembo wa ndani ndio wa kweli. Ubinafsi unaweza kukuvuta chini."},
      {sym:"✨",sw:"Mrigashira",en:"Mrigashira",deity:"Soma",animal:"Nyoka wa Kike",lord:"Mars",personality:"Wewe ni mtafutaji. Una akili ya kutafuta kweli za kina. Wewe huogi katika kile wengine wanaona kwa juu.",strength:"Akili ya udadisi, ujuzi wa kutafuta, ufuatiliaji wa kina",path:"Kushindwa na kupotoshwa. Tafuta — lakini pia kaa na ulichopata."},
      {sym:"✨",sw:"Ardra",en:"Ardra",deity:"Rudra",animal:"Mbwa",lord:"Rahu",personality:"Wewe ni mtu wa mabadiliko ya ghafla. Una nguvu kubwa za kihisia ambazo huleta uharibifu na uponyaji wakati huo huo.",strength:"Uwezo wa kuvunja muundo wa zamani, hisia kubwa, akili ya mageuko",path:"Kujifunza kuvumilia. Sio kila kitu ni cha kuvunja — vingine ni vya kujenga."},
      {sym:"✨",sw:"Punarvasu",en:"Punarvasu",deity:"Aditi",animal:"Paka wa Kike",lord:"Jupiter",personality:"Wewe ni mfariji wa watu. Una uwezo wa kuzaa upya hata baada ya kuanguka. Wewe ni mtu wa familia, nyumba, na mizizi.",strength:"Uponyaji wa kihisia, ukarimu wa nafsi, uwezo wa kuanza tena",path:"Kujipenda mwenyewe kwanza. Hauwezi kuponya wengine ukiwa umevunjika."},
      {sym:"✨",sw:"Pushya",en:"Pushya",deity:"Brihaspati",animal:"Mbuzi",lord:"Saturn",personality:"Wewe ni nyumba ya hekima. Watu hukukimbilia kwa ushauri. Una uwezo wa kuwa nguzo ya familia au jamii.",strength:"Hekima ya kale, uvumilifu, uwezo wa kulisha wengine",path:"Kujifunza kupokea pia, sio kutoa tu. Wewe ni binadamu, sio chemchemi."},
      {sym:"✨",sw:"Ashlesha",en:"Ashlesha",deity:"Nagas",animal:"Paka",lord:"Mercury",personality:"Wewe ni mwerevu na mwenye intuiti ya kina. Una uwezo wa kuona kile kilichofichwa. Lakini pia, hisia zako zinaweza kukushinda.",strength:"Intuiti ya kina, akili ya kuona siri, uwezo wa kuponya na sumu",path:"Kutumia kipawa kwa wema. Wewe una sumu na dawa — chagua kuwa dawa."},
      {sym:"✨",sw:"Magha",en:"Magha",deity:"Pitris (Wazee)",animal:"Panya",lord:"Ketu",personality:"Wewe ni mfalme wa nafsi yako. Una nguvu za asili — heshima inakuja kwako bila kuomba. Watu wako wa zamani wanakuongoza.",strength:"Uongozi wa asili, heshima, uhusiano na ukoo",path:"Unyenyekevu. Mfalme wa kweli huinama kwa hekima, sio kwa nguvu."},
      {sym:"✨",sw:"Purva Phalguni",en:"Purva Phalguni",deity:"Bhaga",animal:"Panya wa Kike",lord:"Venus",personality:"Wewe ni mtu wa raha za maisha. Una upendo, ubunifu, na hupenda kucheza. Maisha yako ni sherehe.",strength:"Furaha ya asili, ubunifu wa kisanaa, uwezo wa kupendwa",path:"Kuona zaidi ya raha. Maumivu pia ni mwalimu — usiyakimbie."},
      {sym:"✨",sw:"Uttara Phalguni",en:"Uttara Phalguni",deity:"Aryaman",animal:"Ng'ombe Dume",lord:"Jua",personality:"Wewe ni mfanyakazi wa muda mrefu. Una uvumilifu, uaminifu, na uwezo wa kujenga mahusiano ya kudumu.",strength:"Uaminifu, uvumilifu, uwezo wa kujenga",path:"Kuendelea hata wakati hujaona matunda. Saturn anakuongoza."},
      {sym:"✨",sw:"Hasta",en:"Hasta",deity:"Savitar",animal:"Nyumbu wa Kike",lord:"Mwezi",personality:"Wewe una mikono ya uponyaji. Sanaa, ufundi, kazi za mikono ni dawa yako. Una akili ya undani na ujuzi wa kushika.",strength:"Ujuzi wa mikono, uponyaji, undani wa kazi",path:"Kuamini kipawa chako. Mwanzo wa wakati huu unakutaka utoe kazi yako."},
      {sym:"✨",sw:"Chitra",en:"Chitra",deity:"Tvashtar",animal:"Tiger wa Kike",lord:"Mars",personality:"Wewe ni msanii wa maisha. Urembo, mtindo, na kuvutia ni karama zako. Una uwezo wa kujenga vitu vya kushangaza.",strength:"Ubunifu wa kuona, ujenzi wa urembo, uwezo wa kuvutia",path:"Kutafuta kina chini ya urembo. Sanaa bila moyo ni mavazi tu."},
      {sym:"✨",sw:"Swati",en:"Swati",deity:"Vayu (Upepo)",animal:"Nyumbu",lord:"Rahu",personality:"Wewe ni kama upepo — huru, ubadilikaji, hauwezi kufungwa. Una uwezo wa kupita katika hali tofauti bila kuumizwa.",strength:"Uhuru wa nafsi, ubadilikaji, uwezo wa kufanya biashara",path:"Kupata mizizi. Upepo unahitaji ardhi ya kupumzika — tafuta yako."},
      {sym:"✨",sw:"Vishakha",en:"Vishakha",deity:"Indra-Agni",animal:"Tiger",lord:"Jupiter",personality:"Wewe ni mtu wa malengo. Una nguvu ya kufuata ndoto zako kupitia kazi ngumu. Ushindi ni nyota yako.",strength:"Uvumilivu wa lengo, kazi ngumu, ushindi",path:"Kujifunza kufurahi safari, sio tu mwisho. Maisha sio mbio tu."},
      {sym:"✨",sw:"Anuradha",en:"Anuradha",deity:"Mitra",animal:"Antelope",lord:"Saturn",personality:"Wewe ni rafiki wa kweli. Una uwezo wa kujenga mahusiano ya kina na ya kudumu. Wewe ni daraja kati ya watu.",strength:"Urafiki wa kweli, ushirikiano, uwezo wa kuongoza kwa upendo",path:"Kujipenda mwenyewe. Wewe ni mfariji wa wengine — toa pia kwako."},
      {sym:"✨",sw:"Jyeshtha",en:"Jyeshtha",deity:"Indra",animal:"Antelope wa Kike",lord:"Mercury",personality:"Wewe ni mkubwa kwa hekima, sio kwa umri. Una uwezo wa kuongoza watu kupitia hali ngumu. Hekima yako ni ya kale.",strength:"Hekima ya kuongoza, uvumilifu, uwezo wa kushinda",path:"Unyenyekevu. Mtu mkubwa wa kweli huinama kwa wadogo wake."},
      {sym:"✨",sw:"Mula",en:"Mula",deity:"Nirriti",animal:"Mbwa wa Kike",lord:"Ketu",personality:"Wewe ni mtafutaji wa mizizi. Una uwezo wa kuvunja kila kitu cha juu ili kufikia ukweli wa ndani. Mabadiliko makubwa ni hadithi yako.",strength:"Kutafuta kweli ya msingi, kuvunja udanganyifu, hekima ya kiroho",path:"Kujenga baada ya kuvunja. Sio kila kitu kinapaswa kupasuliwa."},
      {sym:"✨",sw:"Purva Ashadha",en:"Purva Ashadha",deity:"Apah (Maji)",animal:"Nyani Dume",lord:"Venus",personality:"Wewe ni mshindi wa asili. Una nguvu ya ujasiri na hauwezi kushindwa kwa urahisi. Maji yako yana nguvu.",strength:"Ushindi, ujasiri, uwezo wa kushawishi",path:"Kujifunza kushindwa kwa neema. Hata mshindi wa kweli ana wakati wa kupumzika."},
      {sym:"✨",sw:"Uttara Ashadha",en:"Uttara Ashadha",deity:"Vishvedevas",animal:"Nyani wa Kike",lord:"Jua",personality:"Wewe ni mshindi wa muda mrefu. Hauchezi kwa haraka — unajenga kwa polepole na unashinda kwa muda mrefu.",strength:"Uvumilifu, mafanikio ya muda mrefu, uongozi",path:"Kufurahi mafanikio ya kati. Sio kila kitu ni cha mwisho."},
      {sym:"✨",sw:"Shravana",en:"Shravana",deity:"Vishnu",animal:"Nyani",lord:"Mwezi",personality:"Wewe ni msikilizaji wa hekima. Una uwezo wa kujifunza kupitia kusikia — kile wengine wanasema kinakuongoza.",strength:"Ujifunzaji, hekima ya kusikia, mawasiliano ya kina",path:"Kusema, sio tu kusikia. Sauti yako pia ni hekima."},
      {sym:"✨",sw:"Dhanishta",en:"Dhanishta",deity:"Vasus",animal:"Simba wa Kike",lord:"Mars",personality:"Wewe ni mwana wa muziki na densi. Una uwezo wa kuona uwiano katika sauti na harakati. Wewe ni mzaliwa wa wingi.",strength:"Ubunifu wa muziki, uwezo wa kuvutia wingi, uongozi wa kiroho",path:"Kuona zaidi ya nyenzo. Roho ni hazina, sio tu pesa."},
      {sym:"✨",sw:"Shatabhisha",en:"Shatabhisha",deity:"Varuna",animal:"Farasi wa Kike",lord:"Rahu",personality:"Wewe ni mponyaji wa siri. Una uwezo wa kuona magonjwa ya kihisia na ya mwili. Wewe ni daktari wa kiroho.",strength:"Uponyaji, ujuzi wa siri, uwezo wa kupata kweli",path:"Kushiriki kile unachojua. Hekima yako ni kwa wengine, sio kwako tu."},
      {sym:"✨",sw:"Purva Bhadrapada",en:"Purva Bhadrapada",deity:"Aja Ekapada",animal:"Simba",lord:"Jupiter",personality:"Wewe ni mwana wa mabadiliko makubwa. Una nguvu ya kiroho ya kubadilisha hadithi za watu. Watu wengi watakuogopa pia.",strength:"Nguvu ya kiroho, mabadiliko, uongozi wa kiungu",path:"Upole. Nguvu kubwa zaidi inahitaji moyo wa upole zaidi."},
      {sym:"✨",sw:"Uttara Bhadrapada",en:"Uttara Bhadrapada",deity:"Ahir Budhnya",animal:"Ng'ombe",lord:"Saturn",personality:"Wewe ni mwana wa hekima ya kina. Una uvumilifu na utulivu wa kufundisha. Watu wakubwa watakuja kukuomba ushauri.",strength:"Uvumilifu, hekima ya kufundisha, utulivu",path:"Kuamini kazi yako, hata kama matunda yamechelewa."},
      {sym:"✨",sw:"Revati",en:"Revati",deity:"Pushan",animal:"Tembo wa Kike",lord:"Mercury",personality:"Wewe ni mlinzi wa watoto, wanyama, na watu wadogo. Una huruma kubwa na uwezo wa kuongoza kwa upendo.",strength:"Huruma, ulinzi, uongozi wa upole",path:"Kujilinda mwenyewe. Mlinzi wa wengine pia ni mlinzi wa nafsi yake."}
    ];

    function nakIndex(month,day){
      /* Approximate moon longitude from birth date — uses tropical sun position + average moon motion estimate */
      /* For real accuracy this needs ephemeris; for daily-life use, sun-position-based estimate gives stable values */
      var dt=new Date(2000,month-1,day,12,0,0);
      var jd=2451545.0 + (dt-new Date(2000,0,1,12,0,0))/86400000;
      /* Mean moon longitude formula (simplified) */
      var T=(jd-2451545.0)/36525.0;
      var L=218.3164477+481267.88123421*T-0.0015786*T*T;
      L=((L%360)+360)%360;
      /* Subtract ayanamsa (~24° for Vedic) */
      L=((L-24)%360+360)%360;
      return Math.floor(L/(360/27));
    }

    $("#nakBtn").on("click",function(){
      var d=parseInt($("#nakDay").val(),10),m=parseInt($("#nakMonth").val(),10),y=parseInt($("#nakYear").val(),10);
      if(!d||!m||!y){
        $("#nakResult").html('<div class="nak-card" style="text-align:center;color:#fcd34d">Tafadhali jaza tarehe kabisa.</div>');
        return;
      }
      var idx=nakIndex(m,d);
      var n=NAKSHATRAS[idx];
      if(!n){ $("#nakResult").html(""); return; }
      var html='<div class="nak-card">'+
        '<div class="nak-hero">'+
          '<div class="nak-symbol">✨</div>'+
          '<div>'+
            '<div class="nak-name-sw">'+n.sw+'</div>'+
            '<div class="nak-name-en">Nakshatra '+(idx+1)+' / 27 \u{B7} '+n.en+'</div>'+
            '<div class="nak-deity">Mungu: '+n.deity+' \u{B7} Sayari: '+n.lord+'</div>'+
          '</div>'+
        '</div>'+
        '<div class="nak-block"><div class="nak-block-title">🔮 Tabia Yako</div><p>'+n.personality+'</p></div>'+
        '<div class="nak-block"><div class="nak-block-title">✨ Nguvu Yako</div><p>'+n.strength+'</p></div>'+
        '<div class="nak-block"><div class="nak-block-title">🌱 Njia ya Ukuaji</div><p>'+n.path+'</p></div>'+
      '</div>';
      $("#nakResult").html(html);
      $("html,body").animate({scrollTop:$("#nakResult").offset().top-80},400);
    });
  }
  }catch(e){ if(window.console)console.warn("Nakshatra error:",e); }

try{
  if($("#mzunguko-kichina").length){
    var CZ_ANIMALS=[
      {key:"rat",sw:"Panya",en:"Rat",emoji:"🐭",personality:"Wewe ni mwerevu, mwepesi, na mbunifu. Una uwezo wa kuona fursa ambapo wengine wanaona machafuko.",strengths:"Akili kali, kubaki katika hali ngumu, ubunifu wa kibiashara",challenges:"Tahadhari ya kushikamana na pesa. Pia kujifunza kupumzika.",bestPair:"Joka, Nyani, Ng'ombe",worstPair:"Farasi"},
      {key:"ox",sw:"Ng'ombe",en:"Ox",emoji:"🐂",personality:"Wewe ni mvumilifu, mwaminifu, na imara. Watu wanakuamini kwa sababu unafanya kazi bila kelele.",strengths:"Uvumilifu, kazi ngumu, uaminifu",challenges:"Kujifunza kufunguka. Sio kila kitu lazima ujenge polepole.",bestPair:"Nyoka, Jogoo, Panya",worstPair:"Mbuzi"},
      {key:"tiger",sw:"Chui",en:"Tiger",emoji:"🐅",personality:"Wewe ni jasiri, mzaliwa wa uongozi, mwenye nguvu za asili. Hauogopi kusimama mwenyewe.",strengths:"Ujasiri, uongozi, kuvuta wengine",challenges:"Subira. Sio kila lengo linahitaji kushambulia.",bestPair:"Farasi, Mbwa, Nguruwe",worstPair:"Nyani"},
      {key:"rabbit",sw:"Sungura",en:"Rabbit",emoji:"🐇",personality:"Wewe ni mpole, mzuri, na mwenye intuiti kali. Watu wanakupenda kwa sababu unahisi wengine kwa undani.",strengths:"Upole, intuiti, urembo wa nafsi",challenges:"Kujasaria. Wakati mwingine ni sahihi kusema 'hapana'.",bestPair:"Mbuzi, Nguruwe, Mbwa",worstPair:"Jogoo"},
      {key:"dragon",sw:"Joka",en:"Dragon",emoji:"🐉",personality:"Wewe ni mzaliwa wa nguvu, charisma, na karama. Una uwezo wa kusimama na kuvuta umakini bila kujaribu.",strengths:"Charisma, nguvu, ubunifu wa kiwango cha juu",challenges:"Kushuka chini wakati mwingine. Pia kujifunza kukubaliana na shida.",bestPair:"Panya, Nyani, Jogoo",worstPair:"Mbwa"},
      {key:"snake",sw:"Nyoka",en:"Snake",emoji:"🐍",personality:"Wewe ni mwerevu, mfumbi, na mwenye akili ya kina. Una intuiti kali na uwezo wa kuona kile kilichofichwa.",strengths:"Akili ya kina, intuiti, uwezo wa kustaajabisha",challenges:"Kuamini wengine. Sio kila mtu ni adui.",bestPair:"Ng'ombe, Jogoo, Nyani",worstPair:"Nguruwe"},
      {key:"horse",sw:"Farasi",en:"Horse",emoji:"🐎",personality:"Wewe ni mpenda uhuru, mwepesi, na mwenye shauku. Maisha yako ni safari — hauwezi kusimamishwa.",strengths:"Shauku, kasi, uhuru wa nafsi",challenges:"Subira. Si kila kitu kinaweza kushindwa kwa kasi.",bestPair:"Mbuzi, Chui, Mbwa",worstPair:"Panya"},
      {key:"goat",sw:"Mbuzi",en:"Goat",emoji:"🐐",personality:"Wewe ni msanii, mpole, na mwenye huruma. Una uwezo wa kuona urembo katika kila kitu.",strengths:"Ubunifu wa kisanaa, huruma, hisia ya undani",challenges:"Kujipenda. Wewe huwapenda wengine sana — pia uwapende wewe.",bestPair:"Sungura, Nguruwe, Farasi",worstPair:"Ng'ombe"},
      {key:"monkey",sw:"Nyani",en:"Monkey",emoji:"🐒",personality:"Wewe ni mwerevu, mbunifu, na mpenda mchezo. Una uwezo wa kutatua kile wengine wanaona haiwezekani.",strengths:"Ubunifu, ucheshi, uwezo wa kushinda kwa akili",challenges:"Umakinifu wa muda mrefu. Si kila tatizo lihitaji ufumbuzi wa haraka.",bestPair:"Joka, Panya, Nyoka",worstPair:"Chui"},
      {key:"rooster",sw:"Jogoo",en:"Rooster",emoji:"🐓",personality:"Wewe ni mwaminifu, mwenye nidhamu, na mpenda mpangilio. Watu wanakutegemea kwa sababu hauwezi kudanganya.",strengths:"Uaminifu, nidhamu, ujasiri wa kusema kweli",challenges:"Kuwa wenye huruma na mapungufu ya wengine. Sio kila mtu yuko sahihi muda wote.",bestPair:"Ng'ombe, Nyoka, Joka",worstPair:"Sungura"},
      {key:"dog",sw:"Mbwa",en:"Dog",emoji:"🐕",personality:"Wewe ni mwaminifu, mlinzi, na rafiki wa kweli. Una uwezo wa kuona watu wa kweli na wa uongo.",strengths:"Uaminifu, ulinzi, uadilifu",challenges:"Kuamini ulimwengu. Si kila kitu ni shida — kuna pia neema.",bestPair:"Chui, Farasi, Sungura",worstPair:"Joka"},
      {key:"pig",sw:"Nguruwe",en:"Pig",emoji:"🐖",personality:"Wewe ni mkarimu, mpole, na mpenda maisha. Una uwezo wa kuvuta watu kwa upendo wako wa kweli.",strengths:"Ukarimu, upole, kufurahia maisha",challenges:"Mipaka. Wewe hutoa mengi — jifunze kujipenda pia.",bestPair:"Mbuzi, Sungura, Chui",worstPair:"Nyoka"}
    ];

    var CZ_ELEMENTS=[
      {key:"wood",sw:"Mti",en:"Wood",emoji:"🌳",color:"#22c55e",trait:"Ukuaji, ubunifu, mwanga wa baadaye"},
      {key:"fire",sw:"Moto",en:"Fire",emoji:"🔥",color:"#ef4444",trait:"Shauku, nishati, uongozi wa hisia"},
      {key:"earth",sw:"Ardhi",en:"Earth",emoji:"🌱",color:"#a78bfa",trait:"Uvumilifu, msingi, uwiano"},
      {key:"metal",sw:"Chuma",en:"Metal",emoji:"⚔️",color:"#94a3b8",trait:"Nguvu, nidhamu, undani wa kiroho"},
      {key:"water",sw:"Maji",en:"Water",emoji:"💧",color:"#3b82f6",trait:"Akili, ubadilikaji, hekima ya kina"}
    ];

    $("#czBtn").on("click",function(){
      var y=parseInt($("#czYear").val(),10);
      if(!y || y<1900 || y>2030){
        $("#czResult").html('<div class="cz-card" style="text-align:center;color:#fcd34d">Tafadhali andika mwaka kati ya 1900 na 2030.</div>');
        return;
      }
      /* Chinese zodiac cycle: 1900 = Rat. 12-year animal cycle. */
      var animalIdx=((y-1900)%12+12)%12;
      /* Elements cycle every 2 years, in 10-year cycle: 1900 = Yang Metal. Year ending 0/1=Metal, 2/3=Water, 4/5=Wood, 6/7=Fire, 8/9=Earth */
      var lastDigit=y%10;
      var elementIdx;
      if(lastDigit===4||lastDigit===5) elementIdx=0; /* Wood */
      else if(lastDigit===6||lastDigit===7) elementIdx=1; /* Fire */
      else if(lastDigit===8||lastDigit===9) elementIdx=2; /* Earth */
      else if(lastDigit===0||lastDigit===1) elementIdx=3; /* Metal */
      else elementIdx=4; /* Water — 2,3 */
      var animal=CZ_ANIMALS[animalIdx];
      var element=CZ_ELEMENTS[elementIdx];
      var yinYang=(y%2===0)?"Yang":"Yin";
      var html='<div class="cz-card">'+
        '<span class="cz-emoji">'+animal.emoji+'</span>'+
        '<div class="cz-animal">'+animal.sw+'</div>'+
        '<div style="font-size:13px;color:rgba(255,255,255,.65);letter-spacing:.10em;text-transform:uppercase;font-weight:600;margin-bottom:10px">'+animal.en+' \u{B7} '+y+'</div>'+
        '<div class="cz-element-tag">'+element.emoji+' '+element.sw+' ('+element.en+')<span class="cz-yin-yang">'+yinYang+'</span></div>'+
        '<div class="cz-block"><div class="cz-block-title">🎭 Tabia Yako</div><p>'+animal.personality+'</p></div>'+
        '<div class="cz-block"><div class="cz-block-title">✨ Nguvu</div><p>'+animal.strengths+'</p></div>'+
        '<div class="cz-block"><div class="cz-block-title">🌱 Changamoto</div><p>'+animal.challenges+'</p></div>'+
        '<div class="cz-block"><div class="cz-block-title">❤️ Wakukamilishao</div><p>'+animal.bestPair+'</p></div>'+
        '<div class="cz-block"><div class="cz-block-title">⚡ Tahadhari</div><p>Tofauti kubwa na: '+animal.worstPair+'</p></div>'+
        '<div class="cz-block"><div class="cz-block-title">🌟 Kipengele Chako</div><p><strong>'+element.sw+':</strong> '+element.trait+'</p></div>'+
      '</div>';
      $("#czResult").html(html);
      $("html,body").animate({scrollTop:$("#czResult").offset().top-80},400);
    });
  }
  }catch(e){ if(window.console)console.warn("Chinese Zodiac error:",e); }

try{
  if($("#iching-oracle").length){
    /* Brief I Ching hexagrams in Swahili — name, judgement, image */
    var I_CHING=[
      {n:1,name:"Qian",sw:"Mbingu",msg:"Nguvu ya ubunifu inakuongoza. Ni wakati wa kuchukua hatua za kifalme. Sema 'ndio' kwa wito mkubwa."},
      {n:2,name:"Kun",sw:"Ardhi",msg:"Pokea, sikia, kuwa nguzo. Sio wakati wa kuongoza — wakati wa kupokea hekima."},
      {n:3,name:"Zhun",sw:"Ugumu wa Mwanzo",msg:"Mwanzo ni mgumu. Sio adhabu — ni asili. Endelea polepole, mizizi inakua."},
      {n:4,name:"Meng",sw:"Ujinga wa Vijana",msg:"Sio aibu kutojua. Uliza, jifunze, kubali mwalimu. Hekima inakuja kwa wanyenyekevu."},
      {n:5,name:"Xu",sw:"Kusubiri",msg:"Wakati huu si wa kufanya — ni wa kusubiri kwa imani. Mvua itakuja, lakini siyo leo."},
      {n:6,name:"Song",sw:"Mzozo",msg:"Mzozo hauwezi kushindwa kwa nguvu. Kubali mahali pa kati. Mshindi wa kweli ni mvumilivu."},
      {n:7,name:"Shi",sw:"Jeshi",msg:"Wakati wa nidhamu. Panga, jiandae, kisha tembea. Lakini chunga — vita haitatui kila kitu."},
      {n:8,name:"Bi",sw:"Mshikamano",msg:"Tafuta watu wa kweli. Wakati huu unahitaji mahusiano, sio peke yako. Karibu mtu wa karibu."},
      {n:9,name:"Xiao Chu",sw:"Nguvu Ndogo",msg:"Vitu vidogo vinazidisha. Endelea polepole — wingi haukuji kwa siku moja."},
      {n:10,name:"Lu",sw:"Kutembea",msg:"Tembea kwa heshima. Hata mahali pa hatari hupita kwa upole na unyenyekevu."},
      {n:11,name:"Tai",sw:"Amani",msg:"Anga na ardhi vimekutana. Wakati wa baraka — sherehe, lakini hifadhi kile unachopata."},
      {n:12,name:"Pi",sw:"Kufungwa",msg:"Wakati wa shida unakuja. Jificha kidogo, hifadhi nishati. Mageuko ya wakati yatakuja."},
      {n:13,name:"Tong Ren",sw:"Watu Wenye Roho Moja",msg:"Tafuta jamii inayoshare maono yako. Pamoja, mtaweza kile uliokuwa unaona haiwezekani."},
      {n:14,name:"Da You",sw:"Hazina Kubwa",msg:"Una wingi sasa. Tumia kwa unyenyekevu — mshikamano, sio kujionyesha."},
      {n:15,name:"Qian",sw:"Unyenyekevu",msg:"Unyenyekevu ni dawa. Watu wakubwa wa kweli hutembea chini. Hii ndio njia ya juu."},
      {n:16,name:"Yu",sw:"Shauku",msg:"Furaha ya kweli inakuja kupitia kushiriki. Sherehekea — lakini hifadhi pia wakati wa amani."},
      {n:17,name:"Sui",sw:"Kufuata",msg:"Fuata mtiririko wa wakati. Sio kila kitu kinapaswa kupinga — wakati mwingine, kufuata ni hekima."},
      {n:18,name:"Gu",sw:"Kazi Iliyoharibika",msg:"Kitu kilichoharibika kinahitaji kurekebishwa. Anza polepole, lakini lazima uanze."},
      {n:19,name:"Lin",sw:"Kukaribia",msg:"Mwanga unakaribia. Fursa kubwa inakuja — kuwa tayari, jiandae."},
      {n:20,name:"Guan",sw:"Kutazama",msg:"Tazama bila kuhukumu. Hekima ya leo ni katika kutosema. Hii ni siku ya kufundishwa."},
      {n:21,name:"Shi He",sw:"Kuuma Kupitia",msg:"Kile kinachokuzuia lazima kiondolewe. Sema kweli ngumu — hata kama inauma."},
      {n:22,name:"Bi",sw:"Urembo",msg:"Urembo wa nafsi ni wa kudumu. Vaa kwa heshima ya ndani, sio kwa kuonekana."},
      {n:23,name:"Bo",sw:"Kuondolewa",msg:"Kitu cha zamani kinaondoka. Kubali — kuondoka ni mwanzo wa kuzaliwa."},
      {n:24,name:"Fu",sw:"Kurudi",msg:"Mwanga unarudi baada ya giza. Anza tena — wakati huu utafanikiwa kuliko wa kwanza."},
      {n:25,name:"Wu Wang",sw:"Asili Safi",msg:"Sema ukweli kabisa. Wewe ni nafsi safi — bila masharti, bila uongo."},
      {n:26,name:"Da Chu",sw:"Hifadhi Kubwa",msg:"Nguvu yako inazidi sasa. Hifadhi, jifunze, jiandae. Wakati wa kutoa unakuja."},
      {n:27,name:"Yi",sw:"Lishe",msg:"Angalia kile unachopaki — chakula, mawazo, marafiki. Wewe ni kile unachochukua."},
      {n:28,name:"Da Guo",sw:"Mzigo Mkubwa",msg:"Hali ni nzito. Hifadhi nguvu, sema 'hapana' kwa mengine — mzigo ni mkubwa sana sasa."},
      {n:29,name:"Kan",sw:"Maji Ndefu",msg:"Hali ngumu, lakini ya kweli. Sio kuogopa — kupita kwa makini ndio njia."},
      {n:30,name:"Li",sw:"Moto",msg:"Mwanga wa ndani unang'aa. Toa hekima yako — wengine wanaihitaji."},
      {n:31,name:"Xian",sw:"Ushawishi",msg:"Mtu mpya anakuvutia. Sikia hisia ya kweli, sio kelele. Mahusiano ya kina yanaanzia hapa."},
      {n:32,name:"Heng",sw:"Uvumilifu",msg:"Endelea kufanya kile kilichofanya kazi. Sio wakati wa kubadilisha — wa kudumisha."},
      {n:33,name:"Dun",sw:"Kujitenga",msg:"Wakati wa kupumzika kwa hekima. Toka katika kelele — utarudi imara."},
      {n:34,name:"Da Zhuang",sw:"Nguvu Kubwa",msg:"Una nguvu sasa. Tumia kwa hekima — nguvu bila uvumilifu inajipiga."},
      {n:35,name:"Jin",sw:"Maendeleo",msg:"Unakua, na watu wanakuona. Sherehekea — lakini hifadhi unyenyekevu."},
      {n:36,name:"Ming Yi",sw:"Mwanga Uliojeruhiwa",msg:"Hifadhi mwanga wako kwa siri sasa. Sio wakati wa kuonekana — wakati wa kuhifadhi."},
      {n:37,name:"Jia Ren",sw:"Familia",msg:"Familia ndio msingi. Toa muda — nyumba inakuhitaji zaidi ya kazi."},
      {n:38,name:"Kui",sw:"Upinzani",msg:"Tofauti ni za kawaida. Lakini katika maeneo madogo, kunaweza kuwa na muunganiko."},
      {n:39,name:"Jian",sw:"Vikwazo",msg:"Hali ngumu. Sio kuendelea kwa nguvu — pumzika, fikiria, kisha tafuta njia tofauti."},
      {n:40,name:"Xie",sw:"Ukombozi",msg:"Vikwazo vinaondoka. Wakati wa kupumua, kuachilia, kuanza upya kwa wepesi."},
      {n:41,name:"Sun",sw:"Punguza",msg:"Toa kile kisicho cha lazima. Wakati wa kuachilia — utahisi wepesi mkubwa."},
      {n:42,name:"Yi",sw:"Ongeza",msg:"Wingi unakuja. Toa kwa wengine — wewe ni daraja la baraka, sio mwisho wake."},
      {n:43,name:"Guai",sw:"Kufunua",msg:"Sema kweli iliyofichwa. Hata kama inashtua — ukweli ni dawa."},
      {n:44,name:"Gou",sw:"Mkutano wa Bahati",msg:"Mtu mpya wa muhimu anakuja maishani mwako. Sikia kwa makini — anaweza kubadilisha mengi."},
      {n:45,name:"Cui",sw:"Kukusanyika",msg:"Wakati wa kuleta watu pamoja. Kikundi cha kweli ndio nguvu yako."},
      {n:46,name:"Sheng",sw:"Kupanda",msg:"Unakua — polepole lakini kweli. Endelea, kupanda kwa miti ya msitu huchukua miaka."},
      {n:47,name:"Kun",sw:"Kuchoka",msg:"Umeisha nguvu. Pumzika, jiponye, usitende makubwa sasa. Wakati wa kupona."},
      {n:48,name:"Jing",sw:"Kisima",msg:"Tafuta chanzo cha kweli cha nguvu yako. Kisima cha nafsi kinatakawa kuchimbwa."},
      {n:49,name:"Ge",sw:"Mageuko",msg:"Mabadiliko makubwa yanakuja. Sio adhabu — ni mwito wa kuwa wewe wa kweli."},
      {n:50,name:"Ding",sw:"Sufuria",msg:"Wakati wa kuandaa — kazi yako, hadithi yako. Polepole na kwa makini, utajenga jambo la kudumu."},
      {n:51,name:"Zhen",sw:"Radi",msg:"Mshtuko unakuja. Sio adhabu — ni mwito wa kuamka. Sikia kile kinachosema."},
      {n:52,name:"Gen",sw:"Mlima",msg:"Wakati wa kusimama imara. Sio wakati wa kuhama — wa kukaa, kufikiria, kuwa thabiti."},
      {n:53,name:"Jian",sw:"Maendeleo Polepole",msg:"Hatua moja kwa wakati. Mafanikio ya muda mrefu yanahitaji subira."},
      {n:54,name:"Gui Mei",sw:"Bibi Arusi Mdogo",msg:"Mahusiano mapya yanaomba unyenyekevu. Sio kuwa juu — kuwa mwenzi sahihi."},
      {n:55,name:"Feng",sw:"Wingi",msg:"Wakati wa wingi umefika. Sherehekea, lakini kumbuka — wingi haukai milele."},
      {n:56,name:"Lu",sw:"Mgeni",msg:"Wewe ni mgeni katika ardhi mpya. Sikia, jifunze — usijaribu kuwa mwenyeji haraka."},
      {n:57,name:"Xun",sw:"Upepo Mpole",msg:"Mabadiliko ya upole. Sio mshtuko — bali mtiririko wa kuvuvia. Endelea polepole."},
      {n:58,name:"Dui",sw:"Furaha",msg:"Furaha ya kweli inakuja kupitia kushiriki. Cheka, ongea, kuwa pamoja na watu."},
      {n:59,name:"Huan",sw:"Kuvunja",msg:"Tofauti zinavunjwa. Wakati wa kuponya migawanyiko — fika kwa mtu wa kuumiza."},
      {n:60,name:"Jie",sw:"Mipaka",msg:"Mipaka inakuponya. Sema 'hapana' kwa upendo — wewe sio mtumwa wa watu."},
      {n:61,name:"Zhong Fu",sw:"Ukweli wa Ndani",msg:"Sikia hekima ya ndani. Wewe unajua kile kinachofuata — usiogope kuamini."},
      {n:62,name:"Xiao Guo",sw:"Mzigo Mdogo",msg:"Wakati huu, vitu vidogo vinajulika zaidi. Sema 'asante' kwa mtu mdogo — itazaa."},
      {n:63,name:"Ji Ji",sw:"Tayari Imekamilika",msg:"Umefika. Lakini chunga — baada ya ushindi, kuna hatari ya kupumzika kupita kiasi."},
      {n:64,name:"Wei Ji",sw:"Bado Haijakamilika",msg:"Karibu, lakini bado. Endelea kwa makini — ushindi unakuja, lakini si bila utunzaji."}
    ];

    /* Build hexagram lines from 6 coin tosses (3 coins each) */
    function tossLine(){
      var sum=0;
      for(var i=0;i<3;i++) sum+=Math.random()<0.5?2:3; /* 2=tails(yin), 3=heads(yang) */
      /* 6=old yin, 7=young yang, 8=young yin, 9=old yang */
      return sum;
    }

    function buildHexagram(){
      var lines=[];
      for(var i=0;i<6;i++) lines.push(tossLine());
      return lines;
    }

    function hexagramToNumber(lines){
      /* Each line becomes 1 (yang) or 0 (yin). Build binary, map to King Wen 1-64. */
      /* Use simplified deterministic mapping: lines as 6-bit value + 1 */
      var bits=lines.map(function(l){ return (l===7||l===9)?1:0; });
      var n=bits.reduce(function(s,b){ return s*2+b; },0);
      return (n%64)+1;
    }

    function renderLines(lines){
      return lines.slice().reverse().map(function(l){
        var yang=(l===7||l===9);
        return yang?"<span style=\"color:#fff\">━━━━━━━</span>":"<span style=\"color:#fff\">━━━  ━━━</span>";
      }).join("<br/>");
    }

    var icBusy=false;
    $("#icBtn").on("click",function(){
      var q=($("#icQuestion").val()||"").trim();
      if(!q){
        $("#icQuestion").css("animation","compat-shake .4s ease");
        setTimeout(function(){$("#icQuestion").css("animation","");},420);
        return;
      }
      if(icBusy) return;
      icBusy=true;
      $("#icBtn").prop("disabled",true);
      $("#icResult").empty();

      /* Animate 6 coins */
      var coinHtml="";
      for(var i=0;i<6;i++) coinHtml+='<div class="ic-coin">'+(i+1)+'</div>';
      $("#icCoins").html(coinHtml);
      setTimeout(function(){ $(".ic-coin").addClass("flipping"); },50);

      setTimeout(function(){
        var lines=buildHexagram();
        var num=hexagramToNumber(lines);
        var hex=I_CHING[num-1];
        var html='<div class="ic-card">'+
          '<div class="ic-hex-num">Hexagram '+num+' / 64</div>'+
          '<div class="ic-hexagram">'+renderLines(lines)+'</div>'+
          '<h3 class="ic-name">'+hex.sw+'</h3>'+
          '<div class="ic-name-cn">'+hex.name+'</div>'+
          '<div class="ic-question">'+$("<div/>").text(q).html()+'</div>'+
          '<div class="ic-block">'+
            '<div class="ic-block-title">📜 Hekima ya Hexagram</div>'+
            '<p>'+hex.msg+'</p>'+
          '</div>'+
        '</div>';
        $("#icResult").html(html);
        $("#icBtn").prop("disabled",false);
        icBusy=false;
        $("html,body").animate({scrollTop:$("#icResult").offset().top-80},400);
      },1800);
    });
  }
  }catch(e){ if(window.console)console.warn("I Ching error:",e); }

$("#compatA, #compatB").on("change",function(){
    var $sel=$(this), val=$sel.val(), $wrap=$sel.closest(".compat-select-wrap");
    var symId=$sel.attr("id")==="compatA" ? "#compatSymA" : "#compatSymB";
    if(val){
      var sym=$sel.find("option:selected").data("sym")||"\u2728";
      $(symId).html(sym);
      $wrap.addClass("has-value");
    } else {
      $(symId).html("\u2728");
      $wrap.removeClass("has-value");
    }
  });

$("#bdDay, #bdMonth").on("keydown",function(e){
    if(e.key==="Enter"){ e.preventDefault(); $("#bdBtn").trigger("click"); }
  });

if($("#daftari-tafakari").length){
    var MT_KEY="mtLog_v1";
    function mtLoad(){ try{ return JSON.parse(localStorage.getItem(MT_KEY)||"[]"); }catch(e){ return []; } }
    function mtSave(arr){ localStorage.setItem(MT_KEY,JSON.stringify(arr)); }
    function mtFmtDate(iso){
      try{
        var d=new Date(iso+"T00:00:00");
        var months=["Januari","Februari","Machi","Aprili","Mei","Juni","Julai","Agosti","Septemba","Oktoba","Novemba","Desemba"];
        return d.getDate()+" "+months[d.getMonth()]+" "+d.getFullYear();
      }catch(e){ return iso; }
    }
    function mtComputeStreak(arr){
      if(!arr.length) return 0;
      var dates={};
      arr.forEach(function(e){ dates[e.date]=true; });
      var streak=0;
      var d=new Date();
      d.setHours(0,0,0,0);
      while(true){
        var iso=d.toISOString().slice(0,10);
        if(dates[iso]){ streak++; d.setDate(d.getDate()-1); }
        else if(streak===0){ d.setDate(d.getDate()-1); if(streak===0){ var iso2=d.toISOString().slice(0,10); if(dates[iso2]){ streak++; d.setDate(d.getDate()-1); continue; } } break; }
        else break;
      }
      return streak;
    }
    function mtRender(){
      var arr=mtLoad();
      arr.sort(function(a,b){ return b.date.localeCompare(a.date); });
      var total=arr.length;
      var mins=arr.reduce(function(s,e){ return s+(parseInt(e.dur,10)||0); },0);
      var streak=mtComputeStreak(arr);
      $("#mtTotal").text(total);
      $("#mtMin").text(mins);
      $("#mtStreak").text(streak);
      if(!arr.length){
        $("#mtList").html('<div class="mt-empty">Bado hujahifadhi kipindi chochote. Anza leo \u{2014} hata dakika 5 ni mafanikio.</div>');
        return;
      }
      var html="";
      arr.forEach(function(e,i){
        html+='<div class="mt-item" data-id="'+(e.id||i)+'">'+
          '<div class="mt-item-date">'+mtFmtDate(e.date)+'</div>'+
          '<div class="mt-item-body">'+
            '<div class="mt-item-mantra">'+(e.mantra||"Tafakari kimya")+'</div>'+
            (e.notes?'<div class="mt-item-notes">'+$("<div/>").text(e.notes).html()+'</div>':'')+
          '</div>'+
          '<div class="mt-item-meta">'+
            '<div class="mt-item-dur">'+(e.dur||0)+' dak</div>'+
            '<button class="mt-item-del" type="button" aria-label="Futa kipindi">\u{D7}</button>'+
          '</div>'+
        '</div>';
      });
      $("#mtList").html(html);
    }
    var today=new Date();
    var iso=today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0")+"-"+String(today.getDate()).padStart(2,"0");
    $("#mtDate").val(iso);
    mtRender();

    $("#mtBtn").on("click",function(){
      var date=$("#mtDate").val();
      var dur=parseInt($("#mtDur").val(),10);
      var mantra=$("#mtMantra").val().trim();
      var notes=$("#mtNotes").val().trim();
      if(!date||!dur){ $("#mtBtn").css("animation","compat-shake .4s ease"); setTimeout(function(){$("#mtBtn").css("animation","");},420); return; }
      var arr=mtLoad();
      arr.push({id:Date.now(),date:date,dur:dur,mantra:mantra,notes:notes});
      mtSave(arr);
      $("#mtDur").val("");
      $("#mtMantra").val("");
      $("#mtNotes").val("");
      $("#mtBtn").text("Imehifadhiwa \u2728");
      setTimeout(function(){ $("#mtBtn").html('Hifadhi Kipindi <span aria-hidden="true">\uD83D\uDCDD</span>'); },1400);
      mtRender();
    });

    $("#mtList").on("click",".mt-item-del",function(){
      var id=$(this).closest(".mt-item").data("id");
      var arr=mtLoad().filter(function(e){ return String(e.id)!==String(id); });
      mtSave(arr);
      mtRender();
    });
  }

if($("#sauti-malaika").length){
    var AN_DATA={
      "111":{label:"Lango la Maono",chakra:"Taji (Crown)",intensity:"\u26A1\u26A1\u26A1",headline:"Mawazo yako sasa ni mbegu — kila linalozwa litamea.",message:"Malaika anasema: \"Tunza fikra zako kwa makini, kwa sababu ulimwengu unasikiliza.\" 111 ni lango la kuanza upya — wakati wowote unaona, hakikisha ulichokuwa unafikiri kwa sasa kinakustahili.",action:"Andika kile unachotaka kuvuta katika maisha yako leo, kwa wakati uliopo. Ulimwengu unaweka kumbukumbu.",tags:["Anza Upya","Maono","Uumbaji"]},
      "222":{label:"Imani na Subira",chakra:"Sakrali (Sacral)",intensity:"\u26A1\u26A1",headline:"Endelea — chochote unachokijenga kinakua kwa siri.",message:"Malaika anasema: \"Sio kwa sababu hutaona matunda leo ndiyo mbegu haijakua.\" 222 ni ujumbe wa imani — kazi yako ya hivi karibuni inaruhusiwa, hata kama haionekani.",action:"Pumua kwa kina mara tatu. Sema kwa sauti: 'Nina imani na safari yangu.'",tags:["Imani","Subira","Uwiano"]},
      "333":{label:"Ujumbe wa Walinzi",chakra:"Moyo (Heart)",intensity:"\u26A1\u26A1\u26A1",headline:"Walimu na malaika wamekuzunguka — hauko peke yako.",message:"333 ni ujumbe wa Walinzi wa Kale (Ascended Masters). Wamekuja karibu kukuongoza. Ujumbe wao: \"Tumia kipawa chako sasa. Ulimwengu unahitaji nuru yako.\"",action:"Ongea na walinzi wako kwa sala fupi. Eleza kile unachohitaji msaada wake leo.",tags:["Walimu","Mwanga","Kazi ya Roho"]},
      "444":{label:"Walinzi wa Karibu",chakra:"Mzizi (Root)",intensity:"\u26A1\u26A1\u26A1",headline:"Hauko peke yako — malaika wamekuzunguka pande nne.",message:"444 ni mojawapo ya namba kubwa za ulinzi. Malaika wanasema: \"Tumekulinda kutoka pande nne. Kile unachoshughulikia sasa ni katika mikono salama.\"",action:"Vaa au shika kitu cheupe (au madini) leo. Kumbuka: hauko peke yako.",tags:["Ulinzi","Msingi","Imara"]},
      "555":{label:"Mabadiliko Makubwa",chakra:"Koo (Throat)",intensity:"\u26A1\u26A1\u26A1\u26A1",headline:"Mabadiliko yanakuja — yasubirie kwa moyo wazi.",message:"555 ni ishara ya mabadiliko makubwa yanayokuja. Sio sababu ya kuogopa — bali ni mwaliko wa kuachilia kile kisichokutumikia tena na kufunguka kwa hadithi mpya.",action:"Tafakari swali hili: 'Ni nini kilichokwama maishani mwangu kinachohitaji kuondoka?'",tags:["Mabadiliko","Uhuru","Mkondo Mpya"]},
      "666":{label:"Urekebishaji wa Mawazo",chakra:"Kati ya nyusi (Third Eye)",intensity:"\u26A1\u26A1",headline:"Mawazo yako yanahitaji kurudi katika uwiano.",message:"Tofauti na hadithi za kawaida, 666 si mbaya. Ni ujumbe kwamba umeingia katika fikra za hofu au wasiwasi. Malaika anasema: \"Rejea katika moyo wako, sio kichwa.\"",action:"Tembea nje kwa dakika 10 bila simu. Pumua. Rudi kwa sasa.",tags:["Uwiano","Hofu","Kurejea"]},
      "777":{label:"Mwamko wa Kiroho",chakra:"Taji (Crown)",intensity:"\u26A1\u26A1\u26A1\u26A1",headline:"Uko katika njia sahihi — ulimwengu unakuthibitisha.",message:"777 ni baraka ya kiroho. Maamuzi yako ya hivi karibuni yamewekwa wakfu na ulimwengu. Endelea na safari yako ya kiroho — uko karibu na mwamko mkubwa.",action:"Tafakari kimya kwa dakika 7. Sikia: ulimwengu unakushukuru.",tags:["Mwamko","Baraka","Hekima"]},
      "888":{label:"Tajiri ya Kweli",chakra:"Tumbo la Jua (Solar Plexus)",intensity:"\u26A1\u26A1\u26A1",headline:"Mafanikio ya kifedha na mtiririko wa neema unakuja.",message:"888 ni namba ya mtiririko — pesa, nishati, na mafanikio. Malaika anasema: \"Umetoa, sasa ni wakati wa kupokea. Funguka kwa baraka.\"",action:"Andika orodha ya vitu 8 unavyoshukuru leo. Mtiririko unafuata shukrani.",tags:["Mafanikio","Neema","Mtiririko"]},
      "999":{label:"Mwisho wa Sura",chakra:"Taji (Crown)",intensity:"\u26A1\u26A1\u26A1\u26A1",headline:"Sura inaisha — uko tayari kwa hadithi mpya.",message:"999 ni hatua ya mwisho. Kitu kinaisha — uhusiano, kazi, mtindo wa zamani. Sio kushindwa, bali ni ukamilisho. Uko tayari kwa kile kinachofuata.",action:"Sema kwaheri kwa upendo. Andika barua kwa kile kinachoondoka — ushukuru kabla hakijaondoka.",tags:["Mwisho","Ukamilisho","Mpito"]},
      "1111":{label:"Lango la Wakfu",chakra:"Taji + Macho ya Tatu",intensity:"\u26A1\u26A1\u26A1\u26A1\u26A1",headline:"Hii ni namba ya MIRACLE — ulimwengu umepunguza pazia.",message:"1111 ni mojawapo ya namba zenye nguvu zaidi. Ni lango la wakfu — wakati huo huo unaweza kuwasiliana moja kwa moja na ulimwengu. Ushibo huo: \"Kumbuka unachotaka kweli, kabla ya akili kufunga lango.\"",action:"Funga macho. Sema dua moja kwa sauti — yenye uaminifu kabisa. Ulimwengu unasikia.",tags:["Miracle","Wakfu","Lango"]},
      "1212":{label:"Mwaliko wa Kupanua",chakra:"Macho ya Tatu (Third Eye)",intensity:"\u26A1\u26A1\u26A1\u26A1",headline:"Funguka kwa fursa zinazokuja — usiseme \"si mimi\".",message:"1212 ni mwaliko wa kuvuka mipaka yako ya zamani. Fursa inakuja inayohitaji wewe wa kiwango kipya. Akili ya kale itasema \"haiwezekani\" — usiisikilize.",action:"Andika lengo moja unaloliogopa kuandika. Hapo ndipo malaika wanakuelekeza.",tags:["Upanuaji","Ujasiri","Kiwango Kipya"]}
    };

    function anFallback(num){
      var sum=0;
      String(num).split("").forEach(function(c){ sum+=parseInt(c,10)||0; });
      while(sum>9 && sum!==11 && sum!==22 && sum!==33){
        var s=0; String(sum).split("").forEach(function(c){ s+=parseInt(c,10)||0; });
        sum=s;
      }
      var FB={
        1:{label:"Anza",headline:"Anza tena. Wewe ni mzizi wa hadithi.",message:"Namba 1 inakualika kuanza upya. Una nguvu ya pekee, lakini hairuhusu kujificha. Ulimwengu unakusubiri uchukue hatua ya kwanza.",action:"Andika hatua moja unayoweza kuchukua leo, hata ndogo.",chakra:"Mzizi"},
        2:{label:"Uwiano",headline:"Uwiano. Lifanye kwa pamoja, sio peke yako.",message:"Namba 2 inazungumzia mahusiano na uwiano. Mtu mwingine atakuja maishani mwako kwa msaada — usimkatae.",action:"Mwambie mtu mmoja \"asante\" kwa undani leo.",chakra:"Sakrali"},
        3:{label:"Ubunifu",headline:"Sema. Ulimwengu unataka kusikia sauti yako.",message:"Namba 3 ni ya ubunifu na mawasiliano. Zawadi yako ya maongezi inahitajika sasa.",action:"Andika, paka, au imba kitu kifupi leo. Ubunifu ni wajibu.",chakra:"Koo"},
        4:{label:"Msingi",headline:"Imara. Tengeneza msingi sasa.",message:"Namba 4 inakukumbusha kuhusu msingi imara. Subiri haraka — jenga vizuri.",action:"Tengeneza ratiba moja ya kufuata wiki nzima.",chakra:"Mzizi"},
        5:{label:"Uhuru",headline:"Mabadiliko. Funguka kwa kasi mpya.",message:"Namba 5 ni ya uhuru na safari. Kitu lazima kibadilike maishani mwako sasa.",action:"Badilisha kitu kimoja katika ratiba yako leo.",chakra:"Koo"},
        6:{label:"Upendo",headline:"Familia na nyumba ndio kitovu sasa.",message:"Namba 6 inazungumzia upendo na uangalifu. Mtu wa karibu anakuhitaji.",action:"Pigia simu mtu unayempenda — bila sababu.",chakra:"Moyo"},
        7:{label:"Hekima",headline:"Tafakari. Hekima inakuja kupitia ukimya.",message:"Namba 7 ni ya kiroho. Pumzika, soma, tafakari. Jibu unalolitafuta liko ndani yako.",action:"Kaa kimya kwa dakika 10. Sikia.",chakra:"Taji"},
        8:{label:"Mafanikio",headline:"Mtiririko wa neema na mafanikio unakuja.",message:"Namba 8 ni ya mafanikio na nguvu. Kazi yako ya hivi karibuni itazaa matunda.",action:"Hesabu vitu 8 unavyoshukuru sasa hivi.",chakra:"Tumbo la Jua"},
        9:{label:"Mwisho",headline:"Sura inaisha. Toa shukrani kabla ya kuanza mpya.",message:"Namba 9 ni ya kukamilisha. Maliza kile ulichoanza — usiache nusu nusu.",action:"Maliza jambo moja ulilolianza wiki iliyopita.",chakra:"Taji"},
        11:{label:"Mwamko",headline:"Mwamko wa kiroho — kazi yako ni kufundisha.",message:"Namba 11 ni master number. Una kipawa cha kufundisha na kuongoza wengine kiroho.",action:"Shiriki ujuzi mmoja na mtu mwingine leo.",chakra:"Macho ya Tatu"},
        22:{label:"Mjenzi",headline:"Una uwezo wa kujenga vitu vikubwa duniani.",message:"Namba 22 ni master builder. Ndoto kubwa zako zinawezekana — anza kuzipanga sasa.",action:"Andika ndoto yako kubwa kwa mistari mitatu.",chakra:"Tumbo la Jua"},
        33:{label:"Mwalimu wa Upendo",headline:"Wewe ni mwalimu wa upendo wa ulimwengu.",message:"Namba 33 ni master teacher. Una jukumu la kuonyesha upendo wa kweli kwa wengine.",action:"Toa upendo bila sababu kwa mtu mmoja leo.",chakra:"Moyo"}
      };
      var f=FB[sum]||FB[1];
      return {label:f.label,chakra:f.chakra,intensity:"\u26A1\u26A1",headline:f.headline,message:f.message,action:f.action,tags:["Numerolojia","Jumla: "+sum]};
    }

    var AN_LOG_KEY="anLog_v1";
    function anLoadLog(){ try{ return JSON.parse(localStorage.getItem(AN_LOG_KEY)||"[]"); }catch(e){ return []; } }
    function anSaveLog(a){ localStorage.setItem(AN_LOG_KEY,JSON.stringify(a)); }
    function anRenderLog(){
      var arr=anLoadLog();
      arr.sort(function(a,b){ return b.t-a.t; });
      var top=arr.slice(0,18);
      var html="";
      top.forEach(function(e){
        var d=new Date(e.t);
        var when=d.getDate()+"/"+(d.getMonth()+1);
        html+='<span class="an-log-pill">'+e.num+' <span class="an-log-time">'+when+'</span></span>';
      });
      $("#anLog").html(html);
    }
    anRenderLog();

    function anDecode(numStr){
      var num=String(numStr).replace(/[^0-9]/g,"");
      if(!num){ $("#anResult").html('<div class="an-card" style="text-align:center;color:#fcd34d">Andika namba kwanza.</div>'); return; }
      var data=AN_DATA[num]||anFallback(num);
      var tagHtml=(data.tags||[]).map(function(t){return '<span class="an-tag">'+t+'</span>';}).join('');
      var html='<div class="an-card">'+
        '<div class="an-num-display">'+num+'</div>'+
        '<div class="an-message-lab">'+data.label+' \u{B7} '+data.intensity+' \u{B7} '+data.chakra+'</div>'+
        '<div class="an-headline">"'+data.headline+'"</div>'+
        '<div class="an-block">'+
          '<div class="an-block-title">\uD83D\uDCDC Ujumbe wa Malaika</div>'+
          '<p>'+data.message+'</p>'+
        '</div>'+
        '<div class="an-block">'+
          '<div class="an-block-title">\u2728 Hatua ya Leo</div>'+
          '<p>'+data.action+'</p>'+
        '</div>'+
        (tagHtml?'<div class="an-block"><div class="an-block-title">\uD83D\uDD2E Mada</div><div class="an-tags">'+tagHtml+'</div></div>':'')+
      '</div>';
      $("#anResult").html(html);
      var arr=anLoadLog();
      arr.unshift({num:num,t:Date.now()});
      arr=arr.slice(0,40);
      anSaveLog(arr);
      anRenderLog();
      $("html,body").animate({scrollTop:$("#anResult").offset().top-80},450);
    }

    $("#anBtn").on("click",function(){ anDecode($("#anNum").val()); });
    $("#anNum").on("keydown",function(e){ if(e.which===13){ anDecode($(this).val()); } });
    $(".an-pill").on("click",function(){
      var n=$(this).data("num");
      $("#anNum").val(n);
      anDecode(n);
    });
  }

if($("#tarot-siku").length){
    var TAROT=[
      {n:0,name:"Mpumbavu",en:"The Fool",emoji:"\uD83C\uDF05",up:{head:"Anza safari mpya — moyo wazi ndio kifaa chako.",msg:"Leo ni siku ya kuanza upya. Usisikie sauti zinazokuambia 'unajua nini'. Vaa imani na ujasiri kama nguo. Hatua ndogo leo itakupelekeza mbali zaidi kuliko unavyoweza kufikiri.",avoid:"Kuwa makini sana hadi usiendelee. Hakuna ramani kamili — unaitengeneza unapotembea."},rev:{head:"Hatua za haraka bila kufikiri zinakuhatarisha leo.",msg:"Mpumbavu ulioinuliwa unaonya: pumua kabla ya kuruka. Si kila mwaliko ni wa kweli, na si kila kasi ni kasi nzuri. Tafakari kabla ya kusema 'ndio'.",avoid:"Kufanya maamuzi makubwa kwa kuiga wengine. Hadithi yako ni yako pekee."}},
      {n:1,name:"Mchawi",en:"The Magician",emoji:"\uD83E\uDE84",up:{head:"Una vifaa vyote unavyohitaji — sasa ni kuvitumia.",msg:"Leo Mchawi anasema: una nguvu zote nne — moto, maji, hewa, ardhi — ndani yako. Simama, jielekeze, na tengeneza. Wewe ni daraja kati ya ndoto na ukweli.",avoid:"Kujidanganya kwamba huwezi. Unaweza — sema tu hatua ya kwanza."},rev:{head:"Una nguvu lakini unaiogopa au kuitumia vibaya.",msg:"Mchawi ulioinuliwa: vifaa unayo, lakini umevipoteza maono. Rudi katika uaminifu — bila huo, miujiza haifanyi kazi. Angalia: je, unatumia kipawa chako kwa msingi sahihi?",avoid:"Kushawishi wengine kwa lugha tu. Lugha bila moyo ni uchawi tupu."}},
      {n:2,name:"Kuhani Mwanamke",en:"High Priestess",emoji:"\uD83C\uDF19",up:{head:"Sauti yako ya ndani ni dira sahihi leo.",msg:"Kuhani Mwanamke anasema: kile unachokijua bila kuelezea ndio kweli zaidi leo. Sikia hisia ya tumbo. Hekima haitokei kwa maneno — inatokea kwa ukimya.",avoid:"Kupuuza ndoto au hisia kwa sababu hazina 'mantiki'."},rev:{head:"Umejifunga sana ndani — funguka kwa nje pia.",msg:"Hekima ya ndani imekuwa kuta. Sikiliza pia ushauri wa wengine. Sio kila ukweli unatoka peke yako.",avoid:"Kujificha nyuma ya 'siri' wakati wapendwao wanaomba ukweli."}},
      {n:3,name:"Mfalme Mke",en:"The Empress",emoji:"\uD83C\uDF37",up:{head:"Wakati wa upendo, urembo, na kuzaa kwa kile ulichopanda.",msg:"Mfalme Mke anaonyesha kuwa wakati wako wa kuzaa unakuja — mradi, mtoto, sanaa, au upendo. Tunza nafsi yako kama bustani — mwagilia kwa uangalifu.",avoid:"Kujishutumu kwa kupumzika. Kupumzika ni hatua ya uzazi."},rev:{head:"Umesahau kujipenda kabla ya kupenda wengine.",msg:"Mfalme Mke aliyepinduka anaonya: hauwezi kumwagilia bustani kavu. Anza na wewe mwenyewe leo — kile unachohitaji ni kile unachotoa kwa wengine.",avoid:"Kutoa hadi unakwisha. Mipaka ni upendo, sio kosa."}},
      {n:4,name:"Mfalme",en:"The Emperor",emoji:"\uD83D\uDC51",up:{head:"Imara. Wakati wa kujenga muundo na uongozi.",msg:"Mfalme anasema: leo unahitaji muundo na nidhamu. Andika ratiba, weka mipaka, na kuwa kiongozi wa maisha yako mwenyewe. Wengine watafuata mfano wako.",avoid:"Kushindwa kuamua. Maamuzi ni nguvu."},rev:{head:"Kanuni nyingi sana zimekuwa kifungo.",msg:"Mfalme aliyepinduka: kanuni unazoshikilia zimepoteza maana yake. Funguka tena — sio kila kitu lazima kiwe muundo. Cheka kidogo.",avoid:"Kudhibiti kila mtu na kila kitu. Acha hewa ipenye."}},
      {n:5,name:"Padri Mkuu",en:"The Hierophant",emoji:"\uD83D\uDCFF",up:{head:"Mfundishe au utafute mwalimu — hekima inahitaji daraja.",msg:"Padri Mkuu anaonyesha kuwa leo unahitaji mwongozo — kitabu, mtu, au mila ya kale. Heshimu mizizi. Kile kilichofanya kazi miaka 1000 iliyopita kinaweza kufanya kazi sasa.",avoid:"Kupinga kila mila kwa sababu ni 'ya zamani'."},rev:{head:"Vunja muundo wa zamani — wewe ni mwalimu wako mwenyewe.",msg:"Padri aliyepinduka: imani uliyorithi haikuelimu tena. Tafuta kweli yako mwenyewe, hata kama ni tofauti na ya familia.",avoid:"Kufuata mila tu kwa sababu 'ndivyo ilivyo'."}},
      {n:6,name:"Wapendwa",en:"The Lovers",emoji:"\uD83D\uDC91",up:{head:"Chagua kwa moyo — uchaguzi mkubwa upo mbele yako.",msg:"Wapendwa wanaonyesha uchaguzi mkubwa unaoamua njia mbili. Sikia moyo, sio akili tu. Upendo ni dira sahihi leo — sio tu wa mwingine, bali pia wa kile unachofanya.",avoid:"Kuamua kwa kuogopa kupoteza. Chagua kile kinachokulisha, sio kinachokuhifadhi."},rev:{head:"Tofauti za thamani zinakwamisha uhusiano.",msg:"Wapendwa walipinduka: kuna mvurugu kati ya kile unachotaka na kile uliyochagua. Rudi kwa uaminifu wa moyo. Si kila uhusiano lazima kuendelea.",avoid:"Kukaa kwa sababu ya mazoea, sio upendo."}},
      {n:7,name:"Gari",en:"The Chariot",emoji:"\uD83C\uDFC7",up:{head:"Ushindi unakuja — endelea kwa azma.",msg:"Gari linasema: nguvu mbili ndani yako (akili na hisia, au usiku na mchana) zimepatana sasa. Tumia uimara huu kufikia lengo. Jisukume mbele bila kujali vikwazo.",avoid:"Kuruhusu wengine kukuongoza farasi wako."},rev:{head:"Umepoteza mwelekeo — pumzika ujue unaenda wapi.",msg:"Gari liloinuliwa: unaenda kasi lakini bila ramani. Simama. Pumua. Andika upya lengo lako kabla ya kuendelea.",avoid:"Kuendesha bila kupumzika hadi ujifukara."}},
      {n:8,name:"Nguvu",en:"Strength",emoji:"\uD83E\uDD81",up:{head:"Nguvu yako ya ndani ni upole, sio ushindani.",msg:"Nguvu inasema: simba ndani yako anaweza kufugwa kwa upole, sio nguvu. Una uvumilivu wa kushinda kile kinachoonekana kuwa kibaya. Endelea kwa mapenzi.",avoid:"Kushinda kwa nguvu — itakurudi nyuma."},rev:{head:"Umejisahau — kumbuka nguvu yako ya kweli.",msg:"Nguvu iliyopinduka: umeruhusu hofu au shaka kukushinda. Rudia mantra: 'Mimi ni mwenye nguvu kuliko hofu yangu.' Mara saba.",avoid:"Kushindwa kwa wewe mwenyewe. Hakuna kushindwa kabla hujaacha."}},
      {n:9,name:"Mhamishaji",en:"The Hermit",emoji:"\uD83D\uDD6F\uFE0F",up:{head:"Pumzika peke yako — jibu liko katika ukimya.",msg:"Mhamishaji anasema: leo ni siku ya kujitoa kutoka kelele. Tembea peke yako, soma, andika. Mwanga wako wa ndani utakuongoza, lakini lazima ufuate ukimya kwanza.",avoid:"Kujaza muda na watu na simu kwa sababu unakimbia."},rev:{head:"Umejitenga sana — wakati wa kurudi kwa watu.",msg:"Mhamishaji aliyepinduka: ukimya umekuwa kifungo. Toka, kutana na rafiki, ongea. Hekima inahitaji daraja la mawasiliano.",avoid:"Kujitenga kwa kuogopa kuumizwa tena."}},
      {n:10,name:"Mzunguko wa Bahati",en:"Wheel of Fortune",emoji:"\uD83C\uDFA1",up:{head:"Mzunguko unageuka kwa upande wako — funguka kwa bahati.",msg:"Mzunguko unasema: kile kilichokuwa kibaya kinabadilika sasa. Bahati inakuja kwa namna usiyoitarajia. Kuwa makini — inakuja!",avoid:"Kujifungia hadi usione fursa inayojitokeza."},rev:{head:"Bahati mbaya ni mwaliko wa kujifunza.",msg:"Mzunguko uliopinduka: vitu havilingani sasa. Hii sio adhabu — ni mwalimu. Uliza: 'Nini sina haja ya kujifunza tena?'",avoid:"Kulalamika bila kujifunza somo."}},
      {n:11,name:"Haki",en:"Justice",emoji:"\u2696\uFE0F",up:{head:"Ukweli unashinda — tenda kwa uadilifu.",msg:"Haki inasema: kile kilicho cha kweli kitatokea. Kuwa wazi katika maamuzi yako leo. Mizani ya ulimwengu ni sahihi — pata uhakika.",avoid:"Kufunika ukweli kwa heshima ya kijamii."},rev:{head:"Hujaadika kwa uadilifu — rudi kwenye ukweli.",msg:"Haki iliyopinduka: kuna kitu hujaki kweli. Au mtu fulani amekudanganya. Tafuta ukweli kabla ya kuendelea.",avoid:"Kushawishi nafsi yako kwamba 'sio mbaya sana'."}},
      {n:12,name:"Aliyenyongwa",en:"The Hanged Man",emoji:"\uD83C\uDF00",up:{head:"Pumzika kichwa chini — mtazamo mpya unakuja.",msg:"Aliyenyongwa anasema: kusubiri sio kupotea. Mpango wako wa zamani lazima ufungwe kwa muda. Mtazamo mpya unahitajika — angalia ulimwengu kichwa chini.",avoid:"Kushinikiza haraka. Ufumbuzi unahitaji wakati."},rev:{head:"Umekaa muda mrefu sana — anza kuendelea.",msg:"Aliyenyongwa aliyepinduka: kusubiri kumegeuka kuwa kuepuka. Sasa ni wakati wa kushuka kutoka mti na kuendelea.",avoid:"Kutumia 'subira' kama kisingizio cha kutochukua hatua."}},
      {n:13,name:"Kifo",en:"Death",emoji:"\uD83E\uDD8B",up:{head:"Kitu kinaisha ili kingine kuanze — usiogope.",msg:"Kifo katika tarot SI kifo cha mwili — ni mabadiliko makubwa. Kitu maishani mwako (kazi, mahusiano, mawazo) lazima kifie ili upya uzaliwe. Kubali.",avoid:"Kushikamana na kile kinachofa. Kachilia kwa upendo."},rev:{head:"Unakwama kati ya zamani na kesho.",msg:"Kifo kilichopinduka: unakatazwa mabadiliko. Kitu unahitaji kuachilia, lakini umeshikamana. Pumzika, kisha funguka mkono polepole.",avoid:"Kujiweka katika hadithi za zamani kwa sababu zilikuwa salama."}},
      {n:14,name:"Uvumilivu",en:"Temperance",emoji:"\uD83C\uDF0A",up:{head:"Uwiano. Changanya kile kinachoonekana kupingana.",msg:"Uvumilivu unasema: leo unahitaji kuchanganya nguvu mbili — kazi na mapumziko, akili na moyo, mwili na roho. Pole pole, kwa makini, unayaweza yote.",avoid:"Kuchagua moja kati ya pande mbili. Pengine vyote vimekuhitaji."},rev:{head:"Maisha hayako sawa — rudi katika uwiano.",msg:"Uvumilivu uliopinduka: umetoa moja kupita kiasi. Au unakimbia kupita uwezo wako. Anza upya kwa kupima kila kitu.",avoid:"Kupita uwezo wako wa kweli. Kuwa mkweli kuhusu mipaka."}},
      {n:15,name:"Shetani",en:"The Devil",emoji:"\u26D3\uFE0F",up:{head:"Vifungo unavyoona ni vya kweli — wewe pia una ufunguo.",msg:"Shetani anaonya: kuna kitu unachokishikilia kinachokuumiza — tabia mbaya, uhusiano wa sumu, hofu. Lakini ufunguo wa minyororo uko mfukoni mwako.",avoid:"Kuendelea kwenye njia ya raha ya muda mfupi inayokuumiza muda mrefu."},rev:{head:"Unakaribia kuvunja minyororo — endelea!",msg:"Shetani aliyepinduka ni habari njema: unaona vifungo vyako sasa. Hatua ya kwanza ya uhuru ni kuviona. Sasa ondoa.",avoid:"Kurudi katika tabia ulizokuwa unaiacha. Endelea mbele."}},
      {n:16,name:"Mnara",en:"The Tower",emoji:"\u26A1",up:{head:"Kitu kinaanguka kwa ghafla — lakini ni baraka.",msg:"Mnara unaonya: kitu maishani mwako kinaweza kuanguka leo au wiki hii. Mradi, uhusiano, imani. Sio adhabu — ni ukweli unaotoka. Kile kilichoanguka hakikuwa imara.",avoid:"Kushikamana na kile kinachoanguka. Achilie."},rev:{head:"Mabadiliko yanakuja, lakini si makali kama unavyofikiri.",msg:"Mnara uliopinduka: badala ya anguko, kuna mtetemeko tu. Inatosha kukuamsha. Sasa unaweza kuchukua hatua kabla halijatokea.",avoid:"Kupuuza ishara za mwanzo. Sasa ni wakati wa mabadiliko ya hiari."}},
      {n:17,name:"Nyota",en:"The Star",emoji:"\u2B50",up:{head:"Tumaini limerudi — wewe ni mwanga wa baadaye.",msg:"Nyota inasema: baada ya giza, mwanga unakuja. Ndoto zako ziko hai bado. Tumaini si la kichaa — ni dira ya kweli. Endelea.",avoid:"Kufungia tumaini kwa sababu ya zamani. Zamani sio kioo cha kesho."},rev:{head:"Imani imefichika — anza kupanda mbegu mpya.",msg:"Nyota iliyopinduka: tumaini limetelekezwa kwa muda. Si shida — anza upya kupanda. Hata mbegu moja ya tumaini inaweza kuwa msitu.",avoid:"Kujishawishi kwamba 'mimi ni mtu wa bahati mbaya'."}},
      {n:18,name:"Mwezi",en:"The Moon",emoji:"\uD83C\uDF19",up:{head:"Hisia za ndani zinazungumza — sikiliza ndoto zako.",msg:"Mwezi unaonyesha kile kilichofichwa. Hisia, ndoto, na intuiti yako vinakuongoza leo. Ushuhuda wa kweli sio katika mantiki — bali katika ukimya.",avoid:"Kupuuza ndoto zinazokuja sasa. Andika unapozinduka."},rev:{head:"Hofu zilizokuwa siri zinatoka nje — zikabili.",msg:"Mwezi uliopinduka: hofu ulizokuwa unazificha sasa zinatoka. Hii ni baraka — huwezi kuponya kile kisichoonekana.",avoid:"Kuwekeza katika ukweli wa nusu. Tafuta yote."}},
      {n:19,name:"Jua",en:"The Sun",emoji:"\u2600\uFE0F",up:{head:"Furaha! Wakati wako wa nuru umewasili.",msg:"Jua linasema: leo ni siku ya furaha, mafanikio, na wepesi. Sherehekea kile ulichokifanya. Utoto wako wa ndani unataka kucheza — mruhusu.",avoid:"Kushikilia hata wakati wa furaha. Acha mwanga upenye."},rev:{head:"Furaha ipo, lakini imefichwa nyuma ya mawingu.",msg:"Jua lililopinduka: kuna mwanga ndani yako, lakini umefichika. Tafuta kitu kimoja cha furaha leo, hata kidogo.",avoid:"Kujikatilia furaha kwa sababu 'sio wakati'. Furaha ni haki yako."}},
      {n:20,name:"Hukumu",en:"Judgement",emoji:"\uD83D\uDCEF",up:{head:"Wito wa kiroho unakuja — sikia, kisha jibu.",msg:"Hukumu inasema: kuna wito wa juu unakuja kwa nafsi yako. Ni kazi, ni misheni, ni hadithi ya kufanya. Sikia, kisha simama.",avoid:"Kupuuza sauti ya ndani inayosema 'kuna kitu kingine'."},rev:{head:"Umejihukumu sana — ondoa pingu.",msg:"Hukumu iliyopinduka: unajisamehe sana au unajisamehe. Mafundisho ya zamani kuhusu wewe yameisha. Ruhusu nafsi mpya iibuke.",avoid:"Kushikilia hadithi za zamani kuhusu wewe ni nani."}},
      {n:21,name:"Ulimwengu",en:"The World",emoji:"\uD83C\uDF0D",up:{head:"Umekamilisha — sasa ni wakati wa sherehe.",msg:"Ulimwengu unaonyesha kuwa sura kubwa ya maisha yako imekamilika. Umefika. Sherehekea, kabla ya kuanza sura mpya. Wewe ni hadithi nzima.",avoid:"Kupita haraka kwa sura mpya bila kushukuru iliyopita."},rev:{head:"Karibia umekamilisha — endelea kidogo zaidi.",msg:"Ulimwengu uliopinduka: kuna kitu kidogo kinakosekana kabla ya kukamilisha. Rudi mara moja, weka kwa pamoja, kisha pita.",avoid:"Kuacha mradi karibu na mwisho. Maliza."}}
    ];

    var TD_KEY="td_v1";
    function tdISO(){
      var d=new Date();
      return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
    }
    function tdSeed(s){ var h=0; for(var i=0;i<s.length;i++){ h=((h<<5)-h)+s.charCodeAt(i); h|=0; } return Math.abs(h); }
    function tdLoad(){ try{ return JSON.parse(localStorage.getItem(TD_KEY)||"null"); }catch(e){ return null; } }
    function tdSave(o){ localStorage.setItem(TD_KEY,JSON.stringify(o)); }

    function tdRender(card,reversed){
      var orient=reversed?"reversed":"upright";
      var data=reversed?card.rev:card.up;
      var orientLab=reversed?"Imepinduka":"Imesimama";
      $("#tdFront").html(
        '<div class="td-front-num">'+card.n+' \u{B7} Major Arcana</div>'+
        '<div class="td-front-emoji">'+card.emoji+'</div>'+
        '<div class="td-front-name">'+card.name+'</div>'+
        '<div class="td-front-en">'+card.en+'</div>'+
        '<div class="td-front-orient">'+orientLab+'</div>'
      );
      $("#tdFront").toggleClass("reversed",reversed);
      setTimeout(function(){ $("#tdCard").addClass("flipped"); },80);
      var html='<div class="td-reading-card">'+
        '<div class="td-reading-headline">"'+data.head+'"</div>'+
        '<div class="td-reading-block">'+
          '<div class="td-reading-block-title">\uD83D\uDCD6 Ujumbe wa Kadi</div>'+
          '<p>'+data.msg+'</p>'+
        '</div>'+
        '<div class="td-reading-block">'+
          '<div class="td-reading-block-title">\u26A0\uFE0F Tahadhari</div>'+
          '<p>'+data.avoid+'</p>'+
        '</div>'+
      '</div>'+
      '<div class="td-locked">Kadi hii imehifadhiwa kwa siku nzima \u{2014} rudi kesho kwa mpya.</div>';
      $("#tdReading").html(html);
      $("#tdBtn").prop("disabled",true).text("Kadi Imeshavutwa Leo");
    }

    var saved=tdLoad();
    var todayKey=tdISO();
    if(saved && saved.date===todayKey){
      var card=TAROT[saved.idx];
      tdRender(card,saved.rev);
    }

    $("#tdBtn").on("click",function(){
      var saved=tdLoad();
      var k=tdISO();
      if(saved && saved.date===k){ return; }
      var seed=tdSeed(k+navigator.userAgent.length);
      var idx=seed%TAROT.length;
      var rev=(seed>>>3)%2===1;
      tdSave({date:k,idx:idx,rev:rev});
      tdRender(TAROT[idx],rev);
    });

    $("#tdCard").on("click",function(){ if(!$(this).hasClass("flipped")) $("#tdBtn").trigger("click"); });
  }

if($("#mnyama-roho").length){
    var SPR_QS=[
      {q:"Mahali pa kupumzika unapopenda zaidi:",opts:[
        {e:"\uD83C\uDF33",t:"Msituni — chini ya mti, ukimya wa kijani",ax:{wisdom:2,earth:2}},
        {e:"\uD83C\uDFD4\uFE0F",t:"Mlimani — juu, ukiona kila kitu",ax:{vision:3,fire:1}},
        {e:"\uD83C\uDF0A",t:"Bahari — kwenye maji, mwendo unaobadilika",ax:{flow:3,water:2}},
        {e:"\uD83C\uDFE0",t:"Nyumbani — kati ya watu wapendwa",ax:{loyalty:3,heart:2}}
      ]},
      {q:"Mtu anapokukosea, unafanya nini kwanza:",opts:[
        {e:"\uD83D\uDE21",t:"Najibu mara moja kwa nguvu",ax:{fire:3,courage:2}},
        {e:"\uD83E\uDD14",t:"Nakaa kimya, nafikiria, kisha najibu",ax:{wisdom:3,strategy:2}},
        {e:"\uD83D\uDC94",t:"Naumia kwa ndani, lakini sionyeshi",ax:{heart:3,water:1}},
        {e:"\uD83D\uDEB6",t:"Najitenga nao kabisa",ax:{independent:3,wild:2}}
      ]},
      {q:"Marafiki wanakueleza:",opts:[
        {e:"\uD83D\uDC51",t:"Kiongozi — mtu anayeongoza kundi",ax:{courage:3,fire:2}},
        {e:"\uD83E\uDD89",t:"Mwerevu — ananijua kabla mimi mwenyewe",ax:{wisdom:3,vision:2}},
        {e:"\uD83E\uDD17",t:"Mlinzi — yeyote akihitaji msaada, anaitwa",ax:{heart:3,loyalty:2}},
        {e:"\u2728",t:"Wa kipekee — hawawezi kunielezea kwa lugha",ax:{wild:3,independent:2}}
      ]},
      {q:"Wakati wa maamuzi makubwa, unategemea:",opts:[
        {e:"\uD83D\uDCAD",t:"Akili — naangalia ushahidi wote",ax:{wisdom:3,strategy:2}},
        {e:"\uD83D\uDD25",t:"Hisia ya mara moja — moyo unajua",ax:{fire:2,courage:3}},
        {e:"\uD83C\uDF0A",t:"Hisia ya tumbo — naitilia maanani sana",ax:{water:3,flow:2}},
        {e:"\uD83C\uDF31",t:"Subira — nasubiri mpaka jibu liwepo",ax:{earth:3,wisdom:1}}
      ]},
      {q:"Nguvu yako kubwa zaidi ni:",opts:[
        {e:"\uD83D\uDCAA",t:"Ujasiri — kuendelea hata kwa hofu",ax:{courage:3,fire:2}},
        {e:"\uD83E\uDDE0",t:"Mtazamo — kuona mbali zaidi ya wakati huu",ax:{vision:3,wisdom:2}},
        {e:"\u2764\uFE0F",t:"Upendo — kupenda hata wasiokustahili",ax:{heart:3,loyalty:2}},
        {e:"\uD83E\uDD8B",t:"Ubadilikaji — kubadilika bila kupotea",ax:{flow:3,wild:1}}
      ]},
      {q:"Wakati wa starehe ya kweli, ungependa kuwa:",opts:[
        {e:"\uD83C\uDFB6",t:"Karibu na watu na muziki",ax:{heart:2,fire:2}},
        {e:"\uD83D\uDCD6",t:"Peke yangu na kitabu",ax:{wisdom:2,independent:3}},
        {e:"\uD83C\uDF0C",t:"Nje, ukiangalia anga",ax:{vision:3,wild:2}},
        {e:"\uD83C\uDF73",t:"Nyumbani, ukifanya kitu cha mikono",ax:{earth:3,loyalty:2}}
      ]},
      {q:"Roho yako ya kweli inashangiliwa wakati gani:",opts:[
        {e:"\uD83C\uDFC6",t:"Ninaposhinda kitu kigumu",ax:{courage:3,fire:2}},
        {e:"\uD83D\uDCA1",t:"Ninaposuluhisha kitendawili kigumu",ax:{wisdom:3,strategy:2}},
        {e:"\uD83E\uDD1D",t:"Ninapoona mtu mwingine akifanikiwa",ax:{heart:3,loyalty:2}},
        {e:"\uD83C\uDF05",t:"Ninapoona kitu cha kushangaza katika maumbile",ax:{wild:3,vision:2}}
      ]}
    ];

    var SPR_TOTEMS={
      simba:{name:"Simba",en:"Lion",emoji:"\uD83E\uDD81",msg:"Wewe ni mfalme wa moyo wako. Una nguvu ya kuongoza wengine kwa heshima, sio woga.",gift:"Ujasiri wa asili na uongozi. Watu wanakufuata bila kuomba — kwa sababu unaonyesha njia.",lesson:"Jifunze upole. Nguvu kubwa zaidi sio katika kuangamiza, bali katika kulinda.",ritual:"Kila asubuhi, simama mbele ya kioo na sema kwa sauti: 'Mimi ni simba — najilinda mwenyewe na nawalinda wapendwa.' Acha nguvu yake itembee mwilini mwako.",mantra:"Nina nguvu ya kifalme — ya upendo, sio ya woga."},
      tai:{name:"Tai",en:"Eagle",emoji:"\uD83E\uDD85",msg:"Una uwezo wa kuona zaidi ya wengine. Mtazamo wako ni dira sahihi.",gift:"Vision ya juu — unaona mwelekeo na mafundisho ambapo wengine wanaona machafuko.",lesson:"Sio kila kitu unachokiona kinapaswa kusemwa. Hekima ni kujua nini cha kushiriki na nini cha kuhifadhi.",ritual:"Panda mahali pa juu (mlima, dirisha la juu, paa). Tazama mbali kwa dakika 7. Andika ulichokiona — siyo kwa macho ya nje, bali ya ndani.",mantra:"Naona mbali — na ninaamini kile ninachokiona."},
      mbweha:{name:"Mbweha",en:"Wolf",emoji:"\uD83D\uDC3A",msg:"Una uaminifu wa familia na uhuru wa kiroho — vyote kwa pamoja.",gift:"Uvumilivu wa kundi pamoja na ujasiri wa kuwa peke yako. Wewe ni mwalimu wa intuiti.",lesson:"Sio kila mtu anastahili kupita ndani ya familia yako. Linda nafsi yako kama mama wa watoto wadogo.",ritual:"Wakati wa mwezi mzima, nenda nje (au dirisha) na uongee kimya na mwezi. Sema kile unachohitaji kulinda. Mwezi ni mama wa mbweha.",mantra:"Mimi ni mwaminifu kwa familia yangu — na pia kwa nafsi yangu."},
      tausi:{name:"Tausi",en:"Peacock",emoji:"\uD83E\uDD9A",msg:"Wewe ni urembo wa ulimwengu. Usijifiche — tausi anaposhusha mkia, dunia inashangilia.",gift:"Ubunifu, urembo, na kipawa cha kuonyesha ukweli kwa rangi nyingi.",lesson:"Onyesha kipawa chako bila aibu, lakini pia kumbuka: tausi anajulikana kwa sauti yake — sema ukweli wako kwa sauti.",ritual:"Vaa kitu cha rangi mkali leo, hata kama ni soksi tu. Cheka kwenye kioo. Kumbuka: urembo wako ni dawa kwa wengine.",mantra:"Urembo wangu ni zawadi — sio aibu."},
      bundi:{name:"Bundi",en:"Owl",emoji:"\uD83E\uDD89",msg:"Wewe ni mwalimu wa hekima ya usiku. Unajua siri ambazo wengine hawajawahi kufikiria.",gift:"Hekima ya kina, intuiti ya kiroho, uwezo wa kuona katika giza la nafsi.",lesson:"Hekima isiyoshirikiwa ni rangi inayobaki kwenye chupa. Tafuta watu wanaoweza kukusikia.",ritual:"Wakati wa usiku, kaa kimya kwa dakika 11 bila taa. Sikia sauti za usiku. Andika kile kilichokuja akilini.",mantra:"Najua kile kisichoonekana — na ninaheshimu hekima ya ukimya."},
      kasa:{name:"Kasa",en:"Turtle",emoji:"\uD83D\uDC22",msg:"Wewe ni roho ya kale. Polepole yako sio uvivu — ni hekima ya bahari.",gift:"Uvumilivu, msingi imara, uwezo wa kubeba uzito wa wengine bila kuvunjika.",lesson:"Hata kasa anahitaji kutoka nyumbani mwake mara kwa mara. Funguka kwa fursa mpya.",ritual:"Tafakari kwa dakika 15 ukiwa umeketi chini, mgongo wako mnyoofu. Hisia ya kuwa msingi wa nyumba.",mantra:"Nakwenda kwa kasi yangu mwenyewe — na hiyo ni sahihi."},
      joka:{name:"Joka",en:"Dragon",emoji:"\uD83D\uDC09",msg:"Wewe ni nguvu ya zamani inayozaliwa upya katika mwili wa leo. Una moto wa miaka 1000.",gift:"Nguvu ya kiroho, ujasiri wa kufanya yasiyowezekana, kiongozi wa wengine waliopotea.",lesson:"Moto wako unaweza kuwasha au kuchoma. Jifunze tofauti.",ritual:"Andika kile unachotaka kuachilia kwenye karatasi ndogo. Ichome (kwa uangalifu, juu ya bakuli la chuma). Joka linaponya kwa moto.",mantra:"Mimi ni nguvu ya zamani — naitumia kwa ujenzi, sio uharibifu."},
      nyoka:{name:"Nyoka",en:"Snake",emoji:"\uD83D\uDC0D",msg:"Wewe ni mwalimu wa mabadiliko. Unaweza kuvua ngozi ya zamani na kuanza upya.",gift:"Uponyaji, mabadiliko, kushinda kifo cha kiroho na kurudi imara.",lesson:"Mabadiliko sio adhabu. Vaa mara nyingi zaidi ngozi mpya bila kushtushwa.",ritual:"Bafuni leo. Ukiwa katika maji, fikiria kile unachotaka kuvua kabisa. Maji yanaichukua. Toka kuwa mtu mpya.",mantra:"Naondoa kile kisicho changu tena — na kile kilichobaki ni cha kweli."},
      nyumbu:{name:"Dubu",en:"Bear",emoji:"\uD83D\uDC3B",msg:"Wewe ni nguvu ya msingi. Unaponya kwa uwepo, sio maneno.",gift:"Ulinzi wa kifamilia, uwezo wa kupumzika kwa kina, kuona ukweli bila uongo.",lesson:"Hata dubu wa nguvu zaidi anahitaji kulala wakati wa baridi. Pumzika bila aibu.",ritual:"Lala leo dakika 30 zaidi ya kawaida. Kupumzika ni kazi takatifu kwa dubu.",mantra:"Nguvu yangu inakuja kutoka kwa kupumzika — sio kufanya bila kukoma."},
      ndovu:{name:"Ndovu",en:"Elephant",emoji:"\uD83D\uDC18",msg:"Una kumbukumbu ya kiroho ya muda mrefu. Kile kilichokutokea kinakaa, lakini hakikuvunji.",gift:"Hekima ya familia, uwezo wa kubeba uzito kwa heshima, ulinzi wa wadogo.",lesson:"Sio kila kumbukumbu inahitaji kubebwa. Acha zile zinazokuumiza zipotee.",ritual:"Andika kumbukumbu moja inayokuumiza. Soma kwa sauti. Halafu chana karatasi vipande vidogo. Tupa.",mantra:"Nakumbuka — lakini siko mtumwa wa kumbukumbu."},
      paka:{name:"Paka",en:"Cat",emoji:"\uD83D\uDC08",msg:"Wewe ni nafsi huru. Hauwezi kufungwa, na hii ni baraka, sio shida.",gift:"Intuiti kali, uhuru wa kiroho, uwezo wa kupumzika hata katika mvurugu.",lesson:"Uhuru wako unaweza kuwa kifuniko cha hofu ya uhusiano wa kweli. Funguka pia.",ritual:"Pumzika dakika 20 bila lengo. Hakuna simu, hakuna kitabu. Kuwa kama paka — kuwepo tu.",mantra:"Niko huru kuwa mimi mwenyewe — kabisa."},
      mbweha2:{name:"Mbweha-Mwitu",en:"Fox",emoji:"\uD83E\uDD8A",msg:"Wewe ni mwerevu wa nafsi. Una busara ya kucheka katika hali ngumu.",gift:"Akili ya haraka, ubunifu, uwezo wa kupita katika hali ngumu bila kuumizwa.",lesson:"Akili bila moyo ni shimo. Hakikisha unatumia akili yako kwa wema, sio mchezo tu.",ritual:"Andika tatizo moja unalolikabili. Kisha andika sulu mpya tatu, hata zile za kichaa. Mbweha-mwitu ni mbunifu.",mantra:"Akili yangu ni dawa — na napenda kuitumia kwa wema."}
    };

    function sprTotemFromAxes(ax){
      var pairs=[
        {key:"simba",score:(ax.courage||0)*2+(ax.fire||0)+(ax.heart||0)},
        {key:"tai",score:(ax.vision||0)*2+(ax.wisdom||0)+(ax.fire||0)},
        {key:"mbweha",score:(ax.loyalty||0)*2+(ax.heart||0)+(ax.wild||0)},
        {key:"tausi",score:(ax.heart||0)+(ax.fire||0)+(ax.wild||0)},
        {key:"bundi",score:(ax.wisdom||0)*2+(ax.vision||0)+(ax.independent||0)},
        {key:"kasa",score:(ax.earth||0)*2+(ax.wisdom||0)},
        {key:"joka",score:(ax.fire||0)+(ax.courage||0)+(ax.vision||0)},
        {key:"nyoka",score:(ax.flow||0)+(ax.water||0)+(ax.wisdom||0)},
        {key:"nyumbu",score:(ax.earth||0)+(ax.heart||0)+(ax.loyalty||0)},
        {key:"ndovu",score:(ax.earth||0)+(ax.loyalty||0)+(ax.wisdom||0)},
        {key:"paka",score:(ax.independent||0)*2+(ax.flow||0)+(ax.wild||0)},
        {key:"mbweha2",score:(ax.strategy||0)+(ax.wisdom||0)+(ax.flow||0)}
      ];
      pairs.sort(function(a,b){return b.score-a.score;});
      return pairs[0].key;
    }

    var sprIdx=0,sprAxes={};

    function sprShowQuestion(){
      var q=SPR_QS[sprIdx];
      var optsHtml=q.opts.map(function(o,i){
        return '<button class="spr-opt" data-i="'+i+'" type="button"><span class="spr-opt-emoji">'+o.e+'</span><span>'+o.t+'</span></button>';
      }).join('');
      $("#sprQuiz").addClass("active").html(
        '<div class="spr-q-num">Swali '+(sprIdx+1)+' / '+SPR_QS.length+'</div>'+
        '<div class="spr-q-text">'+q.q+'</div>'+
        '<div class="spr-options">'+optsHtml+'</div>'
      );
      $(".spr-progress-wrap").addClass("active");
      $("#sprProgressFill").css("width",((sprIdx)/SPR_QS.length*100)+"%");
      $("#sprProgressText").text("Swali "+(sprIdx+1)+" / "+SPR_QS.length);
    }

    function sprShowResult(){
      $("#sprQuiz").removeClass("active").empty();
      $(".spr-progress-wrap").removeClass("active");
      $("#sprAction").hide();
      var key=sprTotemFromAxes(sprAxes);
      var t=SPR_TOTEMS[key];
      var html='<div class="spr-totem-card">'+
        '<div class="spr-totem-emoji">'+t.emoji+'</div>'+
        '<div class="spr-totem-name">'+t.name+'</div>'+
        '<div class="spr-totem-en">'+t.en+'</div>'+
        '<div class="spr-totem-msg">'+t.msg+'</div>'+
        '<div class="spr-totem-block">'+
          '<div class="spr-totem-block-title">\uD83C\uDF81 Zawadi Yako</div>'+
          '<p>'+t.gift+'</p>'+
        '</div>'+
        '<div class="spr-totem-block">'+
          '<div class="spr-totem-block-title">\uD83D\uDCDA Somo la Sasa</div>'+
          '<p>'+t.lesson+'</p>'+
        '</div>'+
        '<div class="spr-totem-block">'+
          '<div class="spr-totem-block-title">\uD83D\uDD6F\uFE0F Ritual Yako</div>'+
          '<p>'+t.ritual+'</p>'+
        '</div>'+
        '<div class="spr-totem-mantra">"'+t.mantra+'"</div>'+
        '<button class="spr-restart" id="sprRestart" type="button">Anza Tena</button>'+
      '</div>';
      $("#sprResult").html(html);
      $("html,body").animate({scrollTop:$("#sprResult").offset().top-80},500);
    }

    $("#sprStart").on("click",function(){
      sprIdx=0; sprAxes={};
      $("#sprAction").hide();
      $("#sprResult").empty();
      sprShowQuestion();
    });

    $("#sprQuiz").on("click",".spr-opt",function(){
      var i=parseInt($(this).data("i"),10);
      var ax=SPR_QS[sprIdx].opts[i].ax;
      for(var k in ax){ sprAxes[k]=(sprAxes[k]||0)+ax[k]; }
      sprIdx++;
      if(sprIdx>=SPR_QS.length){ sprShowResult(); }
      else { sprShowQuestion(); }
    });

    $("#sprResult").on("click","#sprRestart",function(){
      $("#sprResult").empty();
      $("#sprAction").show();
      $("html,body").animate({scrollTop:$("#mnyama-roho").offset().top-80},400);
    });
  }

if($("#numerolojia-maisha").length){
    var NM_LETTERS={a:1,b:2,c:3,d:4,e:5,f:6,g:7,h:8,i:9,j:1,k:2,l:3,m:4,n:5,o:6,p:7,q:8,r:9,s:1,t:2,u:3,v:4,w:5,x:6,y:7,z:8};
    var NM_VOWELS={a:1,e:1,i:1,o:1,u:1,y:1};

    function nmReduce(n,keepMaster){
      while(n>9){
        if(keepMaster && (n===11||n===22||n===33)) return n;
        var s=0; String(n).split("").forEach(function(c){ s+=parseInt(c,10)||0; });
        n=s;
      }
      return n;
    }
    function nmSumName(name,filter){
      var n=String(name||"").toLowerCase().replace(/[^a-z]/g,"");
      var sum=0;
      for(var i=0;i<n.length;i++){
        var ch=n[i];
        if(filter==="vowel" && !NM_VOWELS[ch]) continue;
        if(filter==="cons" && NM_VOWELS[ch]) continue;
        sum+=NM_LETTERS[ch]||0;
      }
      return sum;
    }
    function nmLifePath(d,m,y){
      var dr=nmReduce(d,true);
      var mr=nmReduce(m,true);
      var yr=nmReduce(y,true);
      var sum=dr+mr+yr;
      return nmReduce(sum,true);
    }
    function nmPersonalYear(d,m){
      var today=new Date();
      var yr=today.getFullYear();
      var dm=nmReduce(d+m,false);
      var yReduced=nmReduce(yr,false);
      return nmReduce(dm+yReduced,false);
    }

    var NM_DESC={
      lifePath:{
        1:{title:"Kiongozi wa Kibinafsi",msg:"Njia yako ya maisha ni ya kuanzisha — sio kufuata. Una azma ya asili ya kuwa wa kwanza, wa kipekee, na huru. Changamoto: kujifunza kushirikiana bila kupoteza utambulisho wako.",gift:"Ubunifu, uhuru, ujasiri wa kuanza.",challenge:"Kujifunza kushirikiana, kuomba msaada, na kuvumilia wengine."},
        2:{title:"Mpaji Amani",msg:"Wewe ni daraja kati ya watu na nguvu mbili tofauti. Una kipawa cha diplomasia, ushirikiano, na hisia za kina za uhusiano.",gift:"Hisia, diplomasia, ushirikiano.",challenge:"Kujisahau katika kuhudumia wengine. Kuwa na sauti yako pia."},
        3:{title:"Mwasilianaji Bunifu",msg:"Maneno ni dhahabu yako. Una kipawa cha kuelezea, kuburudisha, na kuelimisha. Maisha yako ni hadithi inayohitaji kusimuliwa.",gift:"Ubunifu, mawasiliano, furaha.",challenge:"Kupata kina nyuma ya mwanga. Sio kila kitu lazima kiwe cha mchezo."},
        4:{title:"Mjenzi wa Msingi",msg:"Wewe ni roho ya msingi imara. Unajenga vitu vya kudumu — familia, biashara, mazoea. Maisha yanataka unidhamu na uvumilivu.",gift:"Nidhamu, uthabiti, msingi imara.",challenge:"Kujifunza kufunguka kwa mabadiliko. Sio kila muundo unafaa kuhifadhiwa."},
        5:{title:"Msafiri wa Uhuru",msg:"Roho yako inahitaji uhuru kama mwili unavyohitaji hewa. Maisha yako ni safari ya kujifunza kupitia uzoefu.",gift:"Uhuru, ubadilikaji, ujasiri.",challenge:"Kupata kina katika uhusiano. Sio kila kasi ni kasi nzuri."},
        6:{title:"Mlinzi wa Familia",msg:"Wewe ni roho ya nyumba. Maisha yako yamejaa wajibu wa upendo — familia, jamii, watu wa karibu. Una kipawa cha kuponya.",gift:"Upendo, wajibu, uponyaji.",challenge:"Kujipenda kama unavyowapenda wengine. Mipaka ni upendo."},
        7:{title:"Mtafutaji wa Hekima",msg:"Wewe ni nafsi ya kiroho. Maisha yako yamejaa maswali makubwa — sio jibu rahisi. Hekima yako inakuja kupitia ukimya.",gift:"Hekima, intuiti, uchambuzi wa kina.",challenge:"Kuepuka kujitenga sana. Watu pia ni walimu."},
        8:{title:"Mwenye Mamlaka",msg:"Wewe ni roho ya nguvu na mamlaka. Maisha yanataka uongoze kwa busara, ubadilishe pesa kuwa zana, na uwe mfano wa nguvu sahihi.",gift:"Nguvu, mafanikio, uongozi.",challenge:"Kuepuka kuchanganya nguvu na ukatili. Mamlaka ya kweli ni huduma."},
        9:{title:"Mtumishi wa Ulimwengu",msg:"Wewe ni roho ya zamani. Maisha yako sio kuhusu wewe pekee — bali ulimwengu mzima. Una huruma kubwa.",gift:"Huruma, hekima ya zamani, uongozi wa kiroho.",challenge:"Kujipenda mwenyewe kabla ya kupenda ulimwengu. Mipaka ni dawa."},
        11:{title:"Mwalimu wa Kiroho (Master 11)",msg:"Wewe ni master number — daraja kati ya akili na ulimwengu wa juu. Una kipawa cha intuiti, uongozi wa kiroho, na kuhamasisha wengine.",gift:"Intuiti ya juu, mwamko wa kiroho, kufundisha kwa nuru.",challenge:"Kushughulika na hofu ya kuwa wa kipekee. Tumia kipawa, usijifiche."},
        22:{title:"Mjenzi Mkuu (Master 22)",msg:"Wewe ni master builder — una uwezo wa kujenga vitu vya kudumu kwa ulimwengu. Ndoto kubwa zinawezekana kwako.",gift:"Maono makubwa, uwezo wa kujenga, kuhamasisha wengi.",challenge:"Kujifunza kufanya hatua moja kwa moja. Ndoto kubwa zinahitaji kazi ya kila siku."},
        33:{title:"Mwalimu wa Upendo (Master 33)",msg:"Wewe ni master teacher — kazi yako kuu ni kuonyesha upendo wa kiungu duniani. Una kipawa cha uponyaji.",gift:"Upendo wa kina, uponyaji wa kihisia, kufundisha kwa moyo.",challenge:"Kuepuka kujitoa kupita uwezo. Hata mwalimu anahitaji kupumzika."}
      },
      birthday:{
        1:"Wewe ni mzaliwa wa uongozi — hata bila kutaka, watu wanakufuata.",
        2:"Wewe ni mzaliwa wa uwiano — uhusiano ni jukumu la kiroho.",
        3:"Wewe ni mzaliwa wa furaha — sanaa na maongezi ni dawa yako.",
        4:"Wewe ni mzaliwa wa msingi — unajenga vitu vya muda mrefu.",
        5:"Wewe ni mzaliwa wa uhuru — safari ni shule yako.",
        6:"Wewe ni mzaliwa wa upendo — familia ni misheni yako.",
        7:"Wewe ni mzaliwa wa hekima — ukimya ni mwalimu wako.",
        8:"Wewe ni mzaliwa wa mafanikio — pesa ni zana, sio adui.",
        9:"Wewe ni mzaliwa wa huruma — ulimwengu ni familia yako.",
        11:"Wewe ni mzaliwa wa intuiti (Master) — ndoto zako zina ujumbe.",
        22:"Wewe ni mzaliwa wa miundo mikubwa (Master) — ndoto zako ni za kweli.",
        33:"Wewe ni mzaliwa wa upendo wa kiungu (Master) — moyo wako ni dawa."
      },
      personalYear:{
        1:{theme:"Mwaka wa Kuanza Upya",msg:"Huu ni mwaka wa mbegu. Anzisha vitu vipya — kazi, mahusiano, mikusanyiko ya nguvu. Kile unachopanda mwaka huu kitakua kwa miaka 9 ijayo."},
        2:{theme:"Mwaka wa Subira",msg:"Huu ni mwaka wa kusubiri kwa busara. Sio wa kushinikiza. Kazi yako ni kuimarisha mahusiano na kupanga kwa makini."},
        3:{theme:"Mwaka wa Ubunifu",msg:"Huu ni mwaka wa kuelezea — sanaa, kuandika, mawasiliano. Sauti yako inahitajika. Sio mwaka wa kujificha."},
        4:{theme:"Mwaka wa Kazi Ngumu",msg:"Huu ni mwaka wa msingi. Kazi ya kila siku, mazoea imara, na uvumilivu. Matunda yatakuja, lakini si haraka."},
        5:{theme:"Mwaka wa Mabadiliko",msg:"Huu ni mwaka wa kasi mpya. Funguka kwa fursa zinazokuja. Vitu vinaweza kubadilika ghafla — na ni baraka."},
        6:{theme:"Mwaka wa Wajibu",msg:"Huu ni mwaka wa familia, nyumba, na uponyaji. Mahusiano yanachukua nafasi muhimu. Toa upendo, lakini pia weka mipaka."},
        7:{theme:"Mwaka wa Hekima",msg:"Huu ni mwaka wa kujifunza, kutafakari, na kujirudisha ndani. Kazi za kiroho zinapata kina. Sio mwaka wa kuonyesha — bali wa kujenga ndani."},
        8:{theme:"Mwaka wa Mafanikio",msg:"Huu ni mwaka wa matunda. Kazi za miaka iliyopita zinapata zawadi. Pesa, biashara, na mamlaka zinaongezeka — tumia kwa busara."},
        9:{theme:"Mwaka wa Kukamilisha",msg:"Huu ni mwaka wa kufunga sura. Kile kinachoondoka kinaondoka — usishikilie. Mzunguko unaisha, na mwaka ujao ni wa kuanza upya."}
      }
    };

    function nmRenderDetail(num,key){
      var data;
      if(key==="lifePath"){
        data=NM_DESC.lifePath[num]||NM_DESC.lifePath[nmReduce(num,false)]||{title:"Namba "+num,msg:"Namba ya pekee yenye nishati ya kibinafsi.",gift:"Tofauti yako",challenge:"Kuamini sauti yako"};
        return '<div class="nm-detail"><div class="nm-detail-head"><div class="nm-detail-num">'+num+'</div><div class="nm-detail-info"><div class="nm-detail-lab">Njia ya Maisha</div><div class="nm-detail-title">'+data.title+'</div></div></div><p>'+data.msg+'</p><div class="nm-detail-block"><div class="nm-detail-block-title">\uD83C\uDF81 Zawadi</div><p>'+data.gift+'</p></div><div class="nm-detail-block"><div class="nm-detail-block-title">\u26A1 Changamoto</div><p>'+data.challenge+'</p></div></div>';
      }
      if(key==="birthday"){
        var msg=NM_DESC.birthday[num]||NM_DESC.birthday[nmReduce(num,false)]||"Tarehe yako ina nishati ya pekee.";
        return '<div class="nm-detail"><div class="nm-detail-head"><div class="nm-detail-num">'+num+'</div><div class="nm-detail-info"><div class="nm-detail-lab">Siku ya Kuzaliwa</div><div class="nm-detail-title">Nishati ya Tarehe</div></div></div><p>'+msg+'</p></div>';
      }
      if(key==="expression"){
        data=NM_DESC.lifePath[num]||NM_DESC.lifePath[nmReduce(num,false)];
        return '<div class="nm-detail"><div class="nm-detail-head"><div class="nm-detail-num">'+num+'</div><div class="nm-detail-info"><div class="nm-detail-lab">Hatima (Expression)</div><div class="nm-detail-title">Kile Ulichozaliwa Kufanya</div></div></div><p>Hatima yako ni kazi unayozaliwa kuifanya duniani. Namba '+num+' ina sifa za <strong>'+(data?data.title:"pekee")+'</strong>. '+(data?data.msg:"")+'</p></div>';
      }
      if(key==="soul"){
        data=NM_DESC.lifePath[num]||NM_DESC.lifePath[nmReduce(num,false)];
        return '<div class="nm-detail"><div class="nm-detail-head"><div class="nm-detail-num">'+num+'</div><div class="nm-detail-info"><div class="nm-detail-lab">Tamaa ya Nafsi (Soul Urge)</div><div class="nm-detail-title">Kile Moyo Wako Unataka</div></div></div><p>Hii ni nguvu inayotoka katika moyo wa nafsi yako — kile unachokitamani sana hata bila kuelewa. Namba '+num+' inaonyesha kuwa nafsi yako inatamani <strong>'+(data?data.title.toLowerCase():"hali ya pekee")+'</strong>. '+(data?data.gift:"")+'</p></div>';
      }
      if(key==="personality"){
        data=NM_DESC.lifePath[num]||NM_DESC.lifePath[nmReduce(num,false)];
        return '<div class="nm-detail"><div class="nm-detail-head"><div class="nm-detail-num">'+num+'</div><div class="nm-detail-info"><div class="nm-detail-lab">Sura ya Nje (Personality)</div><div class="nm-detail-title">Kile Wengine Wanachokiona</div></div></div><p>Hii ni sura unayoonyesha duniani kabla wengine kukuelewa kweli. Wanakuona kama <strong>'+(data?data.title.toLowerCase():"mtu wa pekee")+'</strong>. '+(data?data.challenge:"")+'</p></div>';
      }
    }

    $("#nmBtn").on("click",function(){
      var name=$("#nmName").val().trim();
      var d=parseInt($("#nmDay").val(),10);
      var m=parseInt($("#nmMonth").val(),10);
      var y=parseInt($("#nmYear").val(),10);
      if(!name||!d||!m||!y){
        $("#nmResult").html('<div class="nm-detail" style="text-align:center;color:#fcd34d">Tafadhali jaza jina kamili na tarehe kabisa.</div>');
        return;
      }
      var lifePath=nmLifePath(d,m,y);
      var birthday=nmReduce(d,true);
      var expSum=nmSumName(name,"all");
      var expression=nmReduce(expSum,true);
      var soulSum=nmSumName(name,"vowel");
      var soul=nmReduce(soulSum,true);
      var personalitySum=nmSumName(name,"cons");
      var personality=nmReduce(personalitySum,true);
      var py=nmPersonalYear(d,m);
      var pyData=NM_DESC.personalYear[py]||{theme:"Mwaka wa Mzunguko",msg:"Mwaka wa kipekee."};

      var html='<div class="nm-cards">'+
        '<div class="nm-card active" data-key="lifePath" data-num="'+lifePath+'"><div class="nm-card-lab">Njia ya Maisha</div><div class="nm-card-num">'+lifePath+'</div><div class="nm-card-name">Life Path</div></div>'+
        '<div class="nm-card" data-key="birthday" data-num="'+birthday+'"><div class="nm-card-lab">Siku ya Kuzaliwa</div><div class="nm-card-num">'+birthday+'</div><div class="nm-card-name">Birthday</div></div>'+
        '<div class="nm-card" data-key="expression" data-num="'+expression+'"><div class="nm-card-lab">Hatima</div><div class="nm-card-num">'+expression+'</div><div class="nm-card-name">Expression</div></div>'+
        '<div class="nm-card" data-key="soul" data-num="'+soul+'"><div class="nm-card-lab">Tamaa ya Nafsi</div><div class="nm-card-num">'+soul+'</div><div class="nm-card-name">Soul Urge</div></div>'+
        '<div class="nm-card" data-key="personality" data-num="'+personality+'"><div class="nm-card-lab">Sura ya Nje</div><div class="nm-card-num">'+personality+'</div><div class="nm-card-name">Personality</div></div>'+
      '</div>'+
      '<div id="nmDetailWrap">'+nmRenderDetail(lifePath,"lifePath")+'</div>'+
      '<div class="nm-py">'+
        '<div class="nm-py-lab">Mwaka Wako wa Kibinafsi (sasa)</div>'+
        '<div class="nm-py-num">'+py+'</div>'+
        '<div class="nm-py-theme">'+pyData.theme+'</div>'+
        '<div class="nm-py-msg">'+pyData.msg+'</div>'+
      '</div>';
      $("#nmResult").html(html);
      $("html,body").animate({scrollTop:$("#nmResult").offset().top-80},500);
    });

    $("#nmResult").on("click",".nm-card",function(){
      $(".nm-card").removeClass("active");
      $(this).addClass("active");
      var key=$(this).data("key");
      var num=parseInt($(this).data("num"),10);
      $("#nmDetailWrap").html(nmRenderDetail(num,key));
    });
  }

if($("#pendulum-roho").length){
    var PD_KEY="pdLog_v1";
    var PD_ANSWERS={
      yes:{word:"NDIO",rotation:0,messages:[
        "Pendulum imeenda na kurudi — ushuhuda wa wazi. Roho yako tayari inajua jibu hili. Endelea kwa imani.",
        "Mwendo wa pendulum ulisema 'ndio' kabla akili yako kufikia hapo. Hii ni kweli ya nafsi.",
        "Ulimwengu unakuthibitisha. Hatua hii inakushabihiana kabisa — endelea bila wasiwasi.",
        "Ndio — lakini kumbuka: 'ndio' wa pendulum unahitaji 'ndio' wa nafsi pia. Hakikisha unataka kweli."
      ]},
      no:{word:"HAPANA",rotation:90,messages:[
        "Pendulum imekata kwa upande — ujumbe wa wazi wa 'hapana'. Hii sio njia yako. Sikia.",
        "Hapana ya pendulum sio adhabu. Ni mwongozo. Kuna njia bora — endelea kutafuta.",
        "Roho yako tayari inajua hili. Pendulum imekuthibitisha kile akili imekuwa ikikataa kukubali.",
        "Hapana — lakini funga macho na uliza tena baada ya wiki. Wakati pia ni jibu."
      ]},
      maybe:{word:"PENGINE",rotation:45,messages:[
        "Pendulum inakaa katikati — jibu si la wazi sasa. Kuna mambo unayohitaji kuyajua kwanza.",
        "Pengine maana yake: bado mapema sana. Pumua, subiri ushuhuda zaidi, kisha uliza tena.",
        "Mwendo wa kati — kuna pande mbili za hadithi hii. Tafiti kabla ya kuamua.",
        "Pengine ni mwaliko wa kuuliza swali tofauti. Pengine swali la kweli ni jingine."
      ]},
      "not-now":{word:"SIO SASA",rotation:-45,messages:[
        "Pendulum inasita — sio sasa. Wakati ulio sahihi haujafika bado. Endelea na maandalizi.",
        "Sio sasa sio 'kamwe'. Ni 'subiri kidogo'. Tunza imani yako wakati huo.",
        "Roho yako bado haijawa tayari kwa hatua hii. Imarisha msingi kwanza.",
        "Wakati wako unakuja — lakini sio leo. Endelea na kazi ya kila siku kwa imani."
      ]}
    };

    function pdLoadLog(){ try{ return JSON.parse(localStorage.getItem(PD_KEY)||"[]"); }catch(e){ return []; } }
    function pdSaveLog(a){ localStorage.setItem(PD_KEY,JSON.stringify(a)); }
    function pdRenderLog(){
      var arr=pdLoadLog();
      arr.sort(function(a,b){ return b.t-a.t; });
      var html="";
      arr.slice(0,10).forEach(function(e){
        var d=new Date(e.t);
        var when=d.getDate()+"/"+(d.getMonth()+1);
        var ansLab=PD_ANSWERS[e.ans]?PD_ANSWERS[e.ans].word:e.ans;
        html+='<div class="pd-log-item">'+
          '<span class="pd-log-ans">'+ansLab+'</span>'+
          '<span class="pd-log-q">'+$("<div/>").text(e.q).html()+'</span>'+
          '<span class="pd-log-when">'+when+'</span>'+
        '</div>';
      });
      $("#pdLog").html(html);
    }
    pdRenderLog();

    var pdSwinging=false;

    $("#pdBtn").on("click",function(){
      var q=$("#pdQuestion").val().trim();
      if(!q){
        $("#pdQuestion").css("animation","compat-shake .4s ease");
        setTimeout(function(){$("#pdQuestion").css("animation","");},420);
        return;
      }
      if(pdSwinging) return;
      pdSwinging=true;
      $("#pdResult").empty();
      $("#pdString").removeClass("settling locked-yes locked-no locked-maybe locked-not-now").css("--pd-final","").addClass("swinging");
      $("#pdBtn").prop("disabled",true);

      // Determine answer based on question hash for consistency
      var hash=0; for(var i=0;i<q.length;i++){ hash=((hash<<5)-hash)+q.charCodeAt(i); hash|=0; }
      hash+=Date.now()%1000;
      var keys=["yes","no","maybe","not-now"];
      var pick=keys[Math.abs(hash)%4];
      var ansData=PD_ANSWERS[pick];
      var msg=ansData.messages[Math.abs(hash>>3)%ansData.messages.length];

      setTimeout(function(){
        $("#pdString").removeClass("swinging").css("--pd-final",ansData.rotation+"deg").addClass("settling");
        setTimeout(function(){
          $("#pdString").removeClass("settling").addClass("locked-"+pick);
          var html='<div class="pd-answer-card">'+
            '<div class="pd-answer-word">'+ansData.word+'</div>'+
            '<div class="pd-answer-q">'+$("<div/>").text(q).html()+'</div>'+
            '<div class="pd-answer-msg">'+msg+'</div>'+
          '</div>';
          $("#pdResult").html(html);
          var arr=pdLoadLog();
          arr.unshift({q:q,ans:pick,t:Date.now()});
          arr=arr.slice(0,30);
          pdSaveLog(arr);
          pdRenderLog();
          $("#pdBtn").prop("disabled",false);
          pdSwinging=false;
        },4000);
      },2400);
    });
  }

if($("#doshas-ayurveda").length){
    var DOSHA_QS=[
      {q:"Umbo lako la mwili:",opts:[
        {e:"\uD83E\uDD92",t:"Mrefu, mwembamba, mifupa inaonekana",d:"vata"},
        {e:"\uD83C\uDFC3",t:"Kati ya mrefu na mfupi, miguu na mikono ya wastani",d:"pitta"},
        {e:"\uD83E\uDDD8",t:"Mfupi au mzito, mwili imara na mkubwa",d:"kapha"}
      ]},
      {q:"Ngozi yako:",opts:[
        {e:"\u2744\uFE0F",t:"Kavu, baridi, ina mistari mara nyingi",d:"vata"},
        {e:"\u2600\uFE0F",t:"Joto, nyeti, ina madoa au upele",d:"pitta"},
        {e:"\uD83D\uDCA7",t:"Laini, baridi-mvua, haina mstari",d:"kapha"}
      ]},
      {q:"Nywele zako:",opts:[
        {e:"\uD83C\uDF2A\uFE0F",t:"Kavu, nyembamba, dhaifu kuvunjika",d:"vata"},
        {e:"\uD83D\uDD25",t:"Laini, manjano-nyekundu, hupotea mapema",d:"pitta"},
        {e:"\uD83C\uDF0A",t:"Nene, zuri, na mng'ao asilia",d:"kapha"}
      ]},
      {q:"Usingizi wako:",opts:[
        {e:"\uD83C\uDF19",t:"Wepesi, naamka mara nyingi, ndoto nyingi",d:"vata"},
        {e:"\u26A1",t:"Wa wastani, ndoto za kazi au shauku",d:"pitta"},
        {e:"\uD83D\uDE34",t:"Mzito, mrefu, ngumu kuamka",d:"kapha"}
      ]},
      {q:"Njaa na umeng'enyaji wako:",opts:[
        {e:"\uD83C\uDF43",t:"Hubadilika sana, naomba njaa lakini sili sana",d:"vata"},
        {e:"\uD83C\uDF73",t:"Kali sana, nikicheleweshwa nina hasira",d:"pitta"},
        {e:"\uD83C\uDF6F",t:"Polepole, naweza kuruka mlo bila tabu",d:"kapha"}
      ]},
      {q:"Hisia yako kawaida:",opts:[
        {e:"\uD83E\uDD8B",t:"Tahadhari, wasiwasi, hubadilika haraka",d:"vata"},
        {e:"\u2694\uFE0F",t:"Hasira ya haraka, ushindani, kufurahi sana",d:"pitta"},
        {e:"\uD83C\uDF33",t:"Utulivu, subira, nadra kuudhika",d:"kapha"}
      ]},
      {q:"Kumbukumbu yako:",opts:[
        {e:"\u26A1",t:"Najifunza haraka, lakini nasahau haraka",d:"vata"},
        {e:"\uD83C\uDFAF",t:"Najifunza vizuri, kumbukumbu nzuri",d:"pitta"},
        {e:"\uD83E\uDEA8",t:"Najifunza polepole, lakini sisahau",d:"kapha"}
      ]},
      {q:"Hali ya hewa unayopendelea:",opts:[
        {e:"\uD83D\uDD25",t:"Joto na unyevu — sipendi baridi",d:"vata"},
        {e:"\u2744\uFE0F",t:"Baridi na safi — sipendi joto kali",d:"pitta"},
        {e:"\u2600\uFE0F",t:"Joto kavu — sipendi unyevu na baridi",d:"kapha"}
      ]},
      {q:"Mtindo wako wa maongezi:",opts:[
        {e:"\uD83D\uDCAC",t:"Naongea haraka, nahama mada haraka",d:"vata"},
        {e:"\uD83C\uDFA4",t:"Naongea kwa nguvu, kwa uongozi na ushawishi",d:"pitta"},
        {e:"\uD83D\uDC22",t:"Naongea polepole, kwa sauti ya chini",d:"kapha"}
      ]},
      {q:"Wakati wa shida za kifedha:",opts:[
        {e:"\uD83D\uDE30",t:"Hofu kuu, ninanunua vitu kwa kupunguza wasiwasi",d:"vata"},
        {e:"\uD83D\uDCAA",t:"Naunda mpango, nafanya kazi mara mbili",d:"pitta"},
        {e:"\uD83D\uDCE6",t:"Nahifadhi, nasubiri, sina hofu sana",d:"kapha"}
      ]}
    ];

    var DOSHA_DATA={
      vata:{name:"Vata",sw:"Hewa & Anga",emoji:"\uD83C\uDF2C\uFE0F",headline:"Wewe ni nguvu ya hewa — fikra haraka, ubunifu, mwendo wa kasi.",temp:"Wewe ni mwepesi, mwenye ubunifu, na hubadilika haraka. Unaposawazika ni mtu wa shauku na motisha — lakini ukivuruga, hofu na wasiwasi ni adui yako.",foods:["Vyakula vya joto na vya mafuta — uji wa moto, supu, ghee","Mboga za chini ya ardhi — viazi, karoti","Tunda zilizoiva — ndizi, embe, tini","Vyakula vya unyevu — wali na nazi"],avoid:["Vyakula vibichi na baridi","Kahawa nyingi (huzidisha hofu)","Vyakula vya hewa (popcorn, biskuti kavu)","Kufunga (huongeza wasiwasi)"],routine:"Lala mapema (kabla ya 22:00). Amka kwa wakati uleule kila siku. Tafakari na mafuta ya joto (sesame oil) kwa mwili. Hifadhi joto.",herbs:"Ashwagandha kwa amani. Tangawizi kwa umeng'enyaji. Brahmi kwa akili.",season:"Vuli na baridi (Septemba-Februari) ni ngumu zaidi — Vata huongezeka.",mantra:"Mimi ni utulivu. Naporejea kwa msingi wangu, hofu inatoweka."},
      pitta:{name:"Pitta",sw:"Moto & Maji",emoji:"\uD83D\uDD25",headline:"Wewe ni nguvu ya moto — uongozi, ubunifu wa makubwa, ushindani.",temp:"Wewe ni kiongozi wa asili, mwerevu, na mwenye nguvu. Unaposawazika ni mvumbuzi na rafiki wa kweli — lakini ukivuruga, hasira na ukosoaji ni adui yako.",foods:["Vyakula vya baridi na vya kati — saladi, matunda safi","Mboga za majani — bina, mbenge, kale","Vyakula vya kati — wali (sio mkali), oats","Maji baridi na siagi ya nazi"],avoid:["Vyakula vya moto na vya viungo vingi","Pombe (hupiga moto wa Pitta)","Vyakula vya kukaanga","Nyama nyekundu kwa wingi"],routine:"Tafakari ya kati ya mchana (jua kali). Kuogelea au kutembea kwenye maji. Epuka jua la moja kwa moja. Lala kabla ya 23:00.",herbs:"Aloe vera kwa kupoza. Cumin/coriander/fennel kwa umeng'enyaji. Brahmi kwa akili.",season:"Kiangazi (Mei-Agosti) ni ngumu zaidi — Pitta huongezeka.",mantra:"Mimi ni mtu wa baridi na rahisi. Sina haja ya kushinda — niko tayari."},
      kapha:{name:"Kapha",sw:"Ardhi & Maji",emoji:"\uD83C\uDF33",headline:"Wewe ni nguvu ya ardhi — utulivu, upendo, nguvu ya kuvumilia.",temp:"Wewe ni mtu wa nguvu, msingi, na upendo wa kweli. Unaposawazika ni mlinzi na mtulivu — lakini ukivuruga, ulegevu na huzuni ni adui yako.",foods:["Vyakula vya joto, kavu, na vya viungo — supu kali, mahindi","Mboga za majani — kale, mbenge, mboga zenye uchungu","Tunda za jamii ya berries — strawberry, blueberry","Asali kidogo (sio sukari)"],avoid:["Vyakula vya mafuta na vizito — keki, ice cream","Maziwa kwa wingi","Vyakula vibichi","Kula usiku wa marehemu"],routine:"Amka mapema (kabla ya 6:00). Mazoezi ya kila siku — kuchemka jasho ni dawa. Epuka kupumzika sana wakati wa mchana. Tumia mafuta makali (mustard, sunflower).",herbs:"Tangawizi kwa unyevu wa unaozidi. Pilipili ya cayenne kwa moto. Triphala kwa umeng'enyaji.",season:"Mvua na masika (Machi-Mei) ni ngumu zaidi — Kapha huongezeka.",mantra:"Niko hai. Nasimama. Nguvu yangu ya ardhi ni nzuri tu inapotembea."}
    };

    var doshaIdx=0,doshaScore={vata:0,pitta:0,kapha:0};

    function doshaShowQ(){
      var q=DOSHA_QS[doshaIdx];
      var optsHtml=q.opts.map(function(o,i){
        return '<button class="dosha-opt" data-i="'+i+'" type="button"><span class="dosha-opt-emoji">'+o.e+'</span><span>'+o.t+'</span></button>';
      }).join('');
      $("#doshaQuiz").addClass("active").html(
        '<div class="dosha-q-num">Swali '+(doshaIdx+1)+' / '+DOSHA_QS.length+'</div>'+
        '<div class="dosha-q-text">'+q.q+'</div>'+
        '<div class="dosha-options">'+optsHtml+'</div>'
      );
      $(".dosha-progress-wrap").addClass("active");
      $("#doshaProgressFill").css("width",(doshaIdx/DOSHA_QS.length*100)+"%");
      $("#doshaProgressText").text("Swali "+(doshaIdx+1)+" / "+DOSHA_QS.length);
    }

    function doshaShowResult(){
      $("#doshaQuiz").removeClass("active").empty();
      $(".dosha-progress-wrap").removeClass("active");
      $("#doshaAction").hide();
      var total=doshaScore.vata+doshaScore.pitta+doshaScore.kapha;
      var pct={vata:Math.round(doshaScore.vata/total*100),pitta:Math.round(doshaScore.pitta/total*100),kapha:Math.round(doshaScore.kapha/total*100)};
      var sorted=Object.keys(pct).sort(function(a,b){return pct[b]-pct[a];});
      var dom=sorted[0], second=sorted[1];
      var d=DOSHA_DATA[dom];
      var dualText="";
      if(pct[dom]-pct[second]<15){
        dualText=" + <strong>"+DOSHA_DATA[second].name+"</strong>";
      }
      var foodList=d.foods.map(function(f){return '<li>'+f+'</li>';}).join('');
      var avoidList=d.avoid.map(function(f){return '<li>'+f+'</li>';}).join('');
      var html='<div class="dosha-card">'+
        '<div class="dosha-bars">'+
          ['vata','pitta','kapha'].map(function(k){
            var dd=DOSHA_DATA[k];
            return '<div class="dosha-bar-card '+(k===dom?'dominant':'')+'">'+
              '<div class="dosha-bar-name">'+dd.emoji+' '+dd.name+'</div>'+
              '<div class="dosha-bar-element">'+dd.sw+'</div>'+
              '<div class="dosha-bar-track"><div class="dosha-bar-fill '+k+'" style="width:0%" data-pct="'+pct[k]+'"/></div>'+
              '<div class="dosha-bar-pct">'+pct[k]+'%</div>'+
            '</div>';
          }).join('')+
        '</div>'+
        '<div class="dosha-headline">Wewe ni <strong>'+d.name+'</strong>'+dualText+' \u{B7} '+d.sw+' '+d.emoji+'</div>'+
        '<div class="dosha-block"><div class="dosha-block-title">\uD83E\uDE9E Tabia Yako</div><p>'+d.temp+'</p></div>'+
        '<div class="dosha-block"><div class="dosha-block-title">\uD83C\uDF7D\uFE0F Vyakula Vinavyokutuliza</div><ul class="dosha-list">'+foodList+'</ul></div>'+
        '<div class="dosha-block"><div class="dosha-block-title">\u26A0\uFE0F Epuka</div><ul class="dosha-list">'+avoidList+'</ul></div>'+
        '<div class="dosha-block"><div class="dosha-block-title">\uD83C\uDF05 Mtindo wa Kila Siku</div><p>'+d.routine+'</p></div>'+
        '<div class="dosha-block"><div class="dosha-block-title">\uD83C\uDF3F Mimea Inayokufaa</div><p>'+d.herbs+'</p></div>'+
        '<div class="dosha-block"><div class="dosha-block-title">\uD83C\uDF42 Msimu wa Kuwa Makini</div><p>'+d.season+'</p></div>'+
        '<div class="dosha-mantra">"'+d.mantra+'"</div>'+
        '<button class="dosha-restart" id="doshaRestart" type="button">Anza Tena</button>'+
      '</div>';
      $("#doshaResult").html(html);
      setTimeout(function(){
        $(".dosha-bar-fill").each(function(){ $(this).css("width",$(this).data("pct")+"%"); });
      },150);
      $("html,body").animate({scrollTop:$("#doshaResult").offset().top-80},500);
    }

    $("#doshaStart").on("click",function(){
      doshaIdx=0; doshaScore={vata:0,pitta:0,kapha:0};
      $("#doshaAction").hide();
      $("#doshaResult").empty();
      doshaShowQ();
    });
    $("#doshaQuiz").on("click",".dosha-opt",function(){
      var i=parseInt($(this).data("i"),10);
      var d=DOSHA_QS[doshaIdx].opts[i].d;
      doshaScore[d]++;
      doshaIdx++;
      if(doshaIdx>=DOSHA_QS.length) doshaShowResult();
      else doshaShowQ();
    });
    $("#doshaResult").on("click","#doshaRestart",function(){
      $("#doshaResult").empty();
      $("#doshaAction").show();
      $("html,body").animate({scrollTop:$("#doshas-ayurveda").offset().top-80},400);
    });
  }

if($("#mngao-aura").length){
    var AURA_QS=[
      {q:"Wakati wa stress, unafanya nini kwanza:",opts:[
        {e:"\uD83D\uDCAA",t:"Naongeza nguvu za mwili — najishughulisha au mazoezi",c:"red"},
        {e:"\uD83C\uDF70",t:"Najifurahisha — chakula, urafiki, raha",c:"orange"},
        {e:"\uD83D\uDCDA",t:"Nasoma au kuchambua — naelewa tatizo",c:"yellow"},
        {e:"\uD83E\uDD1D",t:"Naomba msaada wa rafiki au familia",c:"green"},
        {e:"\uD83D\uDDE3\uFE0F",t:"Naongea juu yake hadi nipate ufafanuzi",c:"blue"},
        {e:"\uD83E\uDDD8",t:"Natafakari — naangalia ndani ya nafsi",c:"indigo"},
        {e:"\uD83C\uDFA8",t:"Najifanya msanii — natumia ubunifu kuelezea",c:"violet"},
        {e:"\uD83D\uDE4F",t:"Nasali au natafuta uongozi wa kiroho",c:"white"}
      ]},
      {q:"Marafiki wakuelezee kwa neno moja:",opts:[
        {e:"\uD83D\uDD25",t:"Mwenye nguvu",c:"red"},
        {e:"\uD83D\uDE04",t:"Mfurahishaji",c:"orange"},
        {e:"\uD83D\uDCA1",t:"Mwerevu",c:"yellow"},
        {e:"\uD83D\uDC9A",t:"Mlinzi",c:"green"},
        {e:"\uD83D\uDDE3\uFE0F",t:"Mwasilianaji",c:"blue"},
        {e:"\uD83D\uDD2E",t:"Wa kiroho",c:"indigo"},
        {e:"\uD83E\uDD8B",t:"Bunifu",c:"violet"},
        {e:"\uD83D\uDE07",t:"Msafi",c:"white"}
      ]},
      {q:"Maisha ya milele yangekuwa nini kwako:",opts:[
        {e:"\uD83C\uDFD4\uFE0F",t:"Adventure isiyokoma — bila kuchoka",c:"red"},
        {e:"\uD83C\uDF89",t:"Sherehe na watu wapendwa milele",c:"orange"},
        {e:"\uD83D\uDCD6",t:"Kujifunza kila siku, milele",c:"yellow"},
        {e:"\uD83C\uDF33",t:"Bustani na familia, amani ya milele",c:"green"},
        {e:"\uD83D\uDCE1",t:"Kuunganisha watu duniani, milele",c:"blue"},
        {e:"\uD83C\uDF0C",t:"Kuelewa siri za ulimwengu",c:"indigo"},
        {e:"\uD83C\uDFAD",t:"Kuunda sanaa nzuri zaidi kila wakati",c:"violet"},
        {e:"\u2601\uFE0F",t:"Kuwa karibu na Mungu, daima",c:"white"}
      ]},
      {q:"Eneo la mwili linalokuhitaji uponyaji:",opts:[
        {e:"\uD83E\uDDB4",t:"Miguu, magoti — msingi wangu",c:"red"},
        {e:"\uD83D\uDC83",t:"Tumbo, hisia za ubunifu",c:"orange"},
        {e:"\u2600\uFE0F",t:"Tumbo la juu, nguvu ya kibinafsi",c:"yellow"},
        {e:"\u2764\uFE0F",t:"Moyo, kifua",c:"green"},
        {e:"\uD83D\uDDE3\uFE0F",t:"Koo, mawasiliano",c:"blue"},
        {e:"\uD83D\uDC41\uFE0F",t:"Macho, kichwa",c:"indigo"},
        {e:"\uD83D\uDC51",t:"Juu ya kichwa, taji",c:"violet"},
        {e:"\u2728",t:"Mwili wote — nataka usafi kamili",c:"white"}
      ]},
      {q:"Saa ya siku unayopenda zaidi:",opts:[
        {e:"\uD83C\uDF05",t:"Asubuhi mapema — nataka kuanza",c:"red"},
        {e:"\u2600\uFE0F",t:"Mchana wa katikati — joto la jua",c:"orange"},
        {e:"\uD83D\uDCDA",t:"Mchana wa kazi — naelewa vizuri",c:"yellow"},
        {e:"\uD83C\uDF3F",t:"Mchana wa marehemu — bustani na familia",c:"green"},
        {e:"\uD83C\uDF06",t:"Jioni — wakati wa maongezi",c:"blue"},
        {e:"\uD83C\uDF03",t:"Usiku — nyota na ukimya",c:"indigo"},
        {e:"\uD83C\uDF19",t:"Usiku wa giza — sanaa ya ndani",c:"violet"},
        {e:"\uD83C\uDF2B\uFE0F",t:"Alfajiri — kabla ya dunia kuamka",c:"white"}
      ]},
      {q:"Kipawa chako kuu:",opts:[
        {e:"\u2694\uFE0F",t:"Ujasiri wa kushinda vizuizi",c:"red"},
        {e:"\u2764\uFE0F",t:"Kuwafurahisha wengine",c:"orange"},
        {e:"\uD83E\uDDE0",t:"Kufikiri kwa undani na ubunifu",c:"yellow"},
        {e:"\uD83D\uDEE1\uFE0F",t:"Kuponya na kulinda wengine",c:"green"},
        {e:"\uD83D\uDCE2",t:"Kueleza ukweli wazi wazi",c:"blue"},
        {e:"\uD83C\uDF00",t:"Intuiti — najua bila kueleza",c:"indigo"},
        {e:"\uD83C\uDFA8",t:"Sanaa — kuona urembo popote",c:"violet"},
        {e:"\uD83D\uDD4A\uFE0F",t:"Amani — naleta utulivu mahali popote",c:"white"}
      ]},
      {q:"Mahali penye nguvu zaidi kwako:",opts:[
        {e:"\uD83C\uDFDF\uFE0F",t:"Pa ushindani — mchezo, kazi",c:"red"},
        {e:"\uD83C\uDF8A",t:"Pa watu — sherehe, soko",c:"orange"},
        {e:"\uD83C\uDFDB\uFE0F",t:"Pa kujifunza — chuo, maktaba",c:"yellow"},
        {e:"\uD83C\uDF33",t:"Pa asili — msitu, bahari",c:"green"},
        {e:"\uD83C\uDF99\uFE0F",t:"Pa kuongea — mkutano, podcast",c:"blue"},
        {e:"\uD83D\uDD4C",t:"Pa kiroho — msikiti, hekalu",c:"indigo"},
        {e:"\uD83D\uDDBC\uFE0F",t:"Pa sanaa — galeria, studio",c:"violet"},
        {e:"\u26F0\uFE0F",t:"Mlimani — peke yangu na anga",c:"white"}
      ]},
      {q:"Wito wa nafsi yako:",opts:[
        {e:"\uD83D\uDE80",t:"Kushinda kile kinachoogofya",c:"red"},
        {e:"\uD83D\uDC96",t:"Kupenda na kuhudumia",c:"orange"},
        {e:"\uD83C\uDF93",t:"Kufundisha na kushiriki maarifa",c:"yellow"},
        {e:"\uD83C\uDF31",t:"Kuponya watu na ardhi",c:"green"},
        {e:"\uD83D\uDCDC",t:"Kushiriki ukweli na hadithi",c:"blue"},
        {e:"\uD83D\uDD2E",t:"Kuongoza wengine kwa hekima",c:"indigo"},
        {e:"\u2728",t:"Kuunda urembo ulimwenguni",c:"violet"},
        {e:"\u262E\uFE0F",t:"Kuwa mfano wa amani na nuru",c:"white"}
      ]}
    ];

    var AURA_DATA={
      red:{name:"Nyekundu",en:"Red",color:"#dc2626",emoji:"\uD83D\uDD25",tagline:"Nguvu, mwili, uongozi wa kimwili — wewe ni nguvu ya msingi.",personality:"Wewe ni mtu wa nishati kubwa, ujasiri, na mwendo. Unaipenda dunia ya mwili — mchezo, ngono, vita, mafanikio. Ni mwenye huruma kubwa lakini si mtu wa kuiga.",mission:"Kufundisha wengine kuhusu nguvu, ujasiri, na kukabiliana na hofu. Wewe ni shujaa wa nyakati ngumu.",complement:[{c:"Kijani",hex:"#22c55e"},{c:"Bluu",hex:"#3b82f6"}],muddy:"Aura nyekundu inapokuwa 'tope': hasira isiyodhibitiwa, ukatili, ushindani usio na lazima. Tafakari kupoza moto wa ndani.",chakra:"Mzizi (Muladhara) — pumua katika msingi wa mgongo wako. Hisia ya ardhi imara chini yako."},
      orange:{name:"Machungwa",en:"Orange",color:"#f97316",emoji:"\uD83E\uDDE1",tagline:"Furaha, ubunifu, urafiki — wewe ni jua la kijamii.",personality:"Wewe ni mtu wa furaha, ubunifu, na urafiki. Watu wanavutwa nawe kwa joto lako. Una shauku ya maisha — chakula, sanaa, mahusiano.",mission:"Kuleta furaha na ubunifu mahali ambapo paponi giza. Wewe ni mwasilianaji wa moyo.",complement:[{c:"Bluu",hex:"#3b82f6"},{c:"Zambarau",hex:"#a855f7"}],muddy:"Aura ya machungwa inapokuwa 'tope': raha za muda mfupi, kutafuta umakini wa wengine kwa wingi. Rudi katika ubunifu wa ndani.",chakra:"Sakrali (Svadhisthana) — pumua kwenye tumbo la chini. Furaha ni sehemu yako ya kawaida."},
      yellow:{name:"Manjano",en:"Yellow",color:"#facc15",emoji:"\uD83D\uDC9B",tagline:"Akili, ubunifu wa fikra, ujasiri wa kibinafsi — wewe ni jua la akili.",personality:"Wewe ni mtu mwerevu, mwenye ubunifu wa kifikra, na anayependa kujifunza. Akili yako inafanya kazi kwa kasi. Una uongozi wa kibinafsi.",mission:"Kufundisha, kushiriki maarifa, kufungua akili za wengine. Wewe ni mwalimu wa asili.",complement:[{c:"Indigo",hex:"#6366f1"},{c:"Zambarau",hex:"#a855f7"}],muddy:"Aura ya manjano inapokuwa 'tope': kufikiri kupita kiasi, ukosoaji, hofu ya kushindwa. Rudi katika moyo, sio akili pekee.",chakra:"Tumbo la Jua (Manipura) — pumua kwenye tumbo la juu. Akili yako ni nguvu yako."},
      green:{name:"Kijani",en:"Green",color:"#22c55e",emoji:"\uD83D\uDC9A",tagline:"Uponyaji, upendo, asili — wewe ni mfariji wa moyo.",personality:"Wewe ni mtu wa upendo wa kweli, anayejali, na anayetaka kuponya. Una uhusiano wa kina na asili na wanyama. Familia ni muhimu kwako.",mission:"Kuponya — wengine, ardhi, wewe mwenyewe. Wewe ni mtunzaji wa hekalu kuu la moyo.",complement:[{c:"Nyekundu",hex:"#dc2626"},{c:"Pinki",hex:"#ec4899"}],muddy:"Aura ya kijani inapokuwa 'tope': kujitoa kupita kiasi, kuwa mtumwa wa wengine, kushikamana na watu. Jifunze mipaka.",chakra:"Moyo (Anahata) — pumua kifuani. Upendo ni asili yako."},
      blue:{name:"Bluu",en:"Blue",color:"#3b82f6",emoji:"\uD83D\uDC99",tagline:"Mawasiliano, ukweli, intuiti — wewe ni sauti ya kweli.",personality:"Wewe ni mtu wa ukweli, mwasilianaji wa wazi, na anayeona kile kilicho ndani ya watu. Una sauti yenye nguvu — watu wanasikiliza unaposema.",mission:"Kushiriki ukweli, kuelimisha kupitia maongezi, kuwa daraja kati ya watu. Wewe ni mwalimu wa kueleza.",complement:[{c:"Machungwa",hex:"#f97316"},{c:"Manjano",hex:"#facc15"}],muddy:"Aura ya bluu inapokuwa 'tope': kuongea bila kuchunguza, kujifunika nyuma ya maneno mengi. Sema kidogo, kwa moyo zaidi.",chakra:"Koo (Vishuddha) — pumua kooni. Sauti yako ni dawa."},
      indigo:{name:"Indigo",en:"Indigo",color:"#6366f1",emoji:"\uD83C\uDF0C",tagline:"Intuiti ya juu, kuona kile kisichoonekana — wewe ni nyota ya hekima.",personality:"Wewe ni mtu wa intuiti ya kina, anayeona kile wengine hawawezi. Wakati mwingine umejisikia 'mgeni' duniani — ndio sababu. Una hekima ya zamani.",mission:"Kuwa daraja kati ya ulimwengu wa mwili na wa kiroho. Kufundisha intuiti na kuamini kile kisichoonekana.",complement:[{c:"Manjano",hex:"#facc15"},{c:"Machungwa",hex:"#f97316"}],muddy:"Aura ya indigo inapokuwa 'tope': kujitenga sana, hofu ya ulimwengu, kushindwa kuwasiliana. Rudi katika mwili.",chakra:"Macho ya Tatu (Ajna) — pumua kati ya nyusi. Maono yako ni dira."},
      violet:{name:"Zambarau",en:"Violet",color:"#a855f7",emoji:"\uD83D\uDC9C",tagline:"Sanaa, kiroho, mwamko — wewe ni msanii wa nafsi.",personality:"Wewe ni msanii wa nafsi — sio lazima na rangi, lakini katika namna unavyoona dunia. Una hisia za kiungu, na unahisi vibration za sehemu na watu.",mission:"Kuleta urembo na kiroho kwa watu wa kawaida. Kuwakumbusha kuwa wao ni zaidi ya wanavyofikiri.",complement:[{c:"Manjano",hex:"#facc15"},{c:"Kijani",hex:"#22c55e"}],muddy:"Aura ya zambarau inapokuwa 'tope': fikra za kichawi sana, kupotea katika ndoto, kujitenga. Endelea kufanya sanaa katika ulimwengu wa kweli.",chakra:"Taji (Sahasrara) — pumua juu ya kichwa chako. Wewe ni daraja la mbinguni."},
      white:{name:"Nyeupe",en:"White",color:"#f5f5f5",emoji:"\uD83E\uDD0D",tagline:"Usafi, malaika, uponyaji wa juu — wewe ni nuru kamili.",personality:"Wewe ni nafsi ya juu kabisa — usafi, mng'ao wa malaika, na uhusiano wa kina na ulimwengu wa kiroho. Hii ni aura nadra. Una jukumu kubwa.",mission:"Kuwa mwakilishi wa nuru ya kiungu duniani. Kuponya kwa uwepo, sio maneno. Kuonyesha amani ni iwezekanavyo.",complement:[{c:"Dhahabu",hex:"#facc15"},{c:"Zambarau",hex:"#a855f7"}],muddy:"Aura nyeupe inapokuwa 'tope': kujiona bora kuliko wengine, kujitenga, kushindwa kuwa mtu wa kawaida. Rudi ardhini.",chakra:"Taji + Inayotokea juu (8th) — wewe ni daraja la makamilifu. Tafuta msingi pia."}
    };

    var auraIdx=0,auraScore={};

    function auraShowQ(){
      var q=AURA_QS[auraIdx];
      var optsHtml=q.opts.map(function(o,i){
        return '<button class="aura-opt" data-i="'+i+'" type="button"><span class="aura-opt-emoji">'+o.e+'</span><span>'+o.t+'</span></button>';
      }).join('');
      $("#auraQuiz").addClass("active").html(
        '<div class="aura-q-num">Swali '+(auraIdx+1)+' / '+AURA_QS.length+'</div>'+
        '<div class="aura-q-text">'+q.q+'</div>'+
        '<div class="aura-options">'+optsHtml+'</div>'
      );
      $(".aura-progress-wrap").addClass("active");
      $("#auraProgressFill").css("width",(auraIdx/AURA_QS.length*100)+"%");
      $("#auraProgressText").text("Swali "+(auraIdx+1)+" / "+AURA_QS.length);
    }

    function auraShowResult(){
      $("#auraQuiz").removeClass("active").empty();
      $(".aura-progress-wrap").removeClass("active");
      $("#auraAction").hide();
      var dom=null,max=-1;
      for(var k in auraScore){ if(auraScore[k]>max){max=auraScore[k];dom=k;} }
      var d=AURA_DATA[dom];
      var compHtml=d.complement.map(function(c){
        return '<span class="aura-comp-pill"><span class="aura-comp-dot" style="background:'+c.hex+'"/>'+c.c+'</span>';
      }).join('');
      var html='<div class="aura-card" style="--aura-color:'+d.color+'">'+
        '<div class="aura-orb-wrap"><div class="aura-orb" style="--aura-color:'+d.color+'"/></div>'+
        '<div class="aura-name">'+d.emoji+' '+d.name+'</div>'+
        '<div class="aura-en">'+d.en+' Aura</div>'+
        '<div class="aura-tagline">'+d.tagline+'</div>'+
        '<div class="aura-block"><div class="aura-block-title">\uD83E\uDE9E Tabia Yako</div><p>'+d.personality+'</p></div>'+
        '<div class="aura-block"><div class="aura-block-title">\uD83C\uDFAF Misheni Yako</div><p>'+d.mission+'</p></div>'+
        '<div class="aura-block"><div class="aura-block-title">\uD83C\uDF08 Rangi Zinazokukamilisha</div><div class="aura-complement">'+compHtml+'</div></div>'+
        '<div class="aura-block"><div class="aura-block-title">\u26A0\uFE0F Tahadhari (Aura "Tope")</div><p>'+d.muddy+'</p></div>'+
        '<div class="aura-block"><div class="aura-block-title">\uD83E\uDDD8 Mazoezi ya Chakra</div><p>'+d.chakra+'</p></div>'+
        '<button class="aura-restart" id="auraRestart" type="button">Anza Tena</button>'+
      '</div>';
      $("#auraResult").html(html);
      $("html,body").animate({scrollTop:$("#auraResult").offset().top-80},500);
    }

    $("#auraStart").on("click",function(){
      auraIdx=0; auraScore={};
      $("#auraAction").hide();
      $("#auraResult").empty();
      auraShowQ();
    });
    $("#auraQuiz").on("click",".aura-opt",function(){
      var i=parseInt($(this).data("i"),10);
      var c=AURA_QS[auraIdx].opts[i].c;
      auraScore[c]=(auraScore[c]||0)+1;
      auraIdx++;
      if(auraIdx>=AURA_QS.length) auraShowResult();
      else auraShowQ();
    });
    $("#auraResult").on("click","#auraRestart",function(){
      $("#auraResult").empty();
      $("#auraAction").show();
      $("html,body").animate({scrollTop:$("#mngao-aura").offset().top-80},400);
    });
  }

if($("#frikuensi-uponyaji").length){
    var SH_FREQS=[
      {hz:174,name:"Uponyaji wa Maumivu",emoji:"\uD83E\uDE79",tag:"Foundation",chakra:"Msingi wa mwili",benefit:"Frikuensi ya 174Hz hupunguza maumivu ya mwili na kihisia. Hutoa hisia ya usalama na huponya nyuso za ndani. Tumia unapojisikia maumivu yoyote \u{2014} ya mgongo, ya kichwa, au ya moyo wa ndani.",duration:"Dakika 7-15"},
      {hz:285,name:"Urekebishaji wa Tishu",emoji:"\uD83C\uDF31",tag:"Healing",chakra:"Tishu na seli",benefit:"285Hz hutuma ujumbe kwa tishu zilizoumia kurekebishika. Frequency ya cellular regeneration. Tumia baada ya majeraha au upasuaji.",duration:"Dakika 10-20"},
      {hz:396,name:"Mzizi (Solfeggio UT)",emoji:"\uD83D\uDFE5",tag:"Root Chakra",chakra:"Mzizi (Muladhara)",benefit:"396Hz huondoa hofu na hatia. Inakurudisha katika msingi wa usalama. Tumia ukijisikia hofu ya kifedha, hofu ya kuwa peke yako, au hatia ya zamani.",duration:"Dakika 7-12"},
      {hz:417,name:"Mabadiliko (Solfeggio RE)",emoji:"\uD83D\uDFE7",tag:"Sacral Chakra",chakra:"Sakrali (Svadhisthana)",benefit:"417Hz hufuta athari za zamani na huleta mabadiliko mapya. Tumia unapotaka kuachilia tabia mbaya au uhusiano wa sumu.",duration:"Dakika 10-15"},
      {hz:432,name:"Sauti ya Ulimwengu",emoji:"\uD83C\uDF0C",tag:"Universal",chakra:"Mwili wote",benefit:"432Hz inajulikana kama frikuensi ya ulimwengu \u{2014} inalingana na vibration ya asili ya dunia. Inapumzisha akili na kupatana mfumo wa neva. Bora kabla ya kulala.",duration:"Dakika 15-30"},
      {hz:528,name:"Muujiza & DNA (MI)",emoji:"\uD83D\uDFE8",tag:"Solar Plexus",chakra:"Tumbo la Jua",benefit:"528Hz inaitwa 'frikuensi ya muujiza'. Wachunguzi wanasema inarekebisha DNA. Inaongeza mtiririko wa upendo, amani, na mafanikio. Frikuensi ya kujipenda.",duration:"Dakika 10-20"},
      {hz:639,name:"Uhusiano (FA)",emoji:"\uD83D\uDFE9",tag:"Heart Chakra",chakra:"Moyo (Anahata)",benefit:"639Hz inakuza upendo, msamaha, na uhusiano wa kweli. Tumia unapotaka kuponya uhusiano au kufungua moyo baada ya kuumizwa.",duration:"Dakika 10-15"},
      {hz:741,name:"Uwazi (SOL)",emoji:"\uD83D\uDFE6",tag:"Throat Chakra",chakra:"Koo (Vishuddha)",benefit:"741Hz hufungua mawasiliano ya wazi na huondoa sumu. Tumia kabla ya maongezi muhimu au unapohitaji kueleza ukweli wako.",duration:"Dakika 7-12"},
      {hz:963,name:"Mwamko (Solfeggio LA)",emoji:"\uD83D\uDFEA",tag:"Crown Chakra",chakra:"Taji (Sahasrara)",benefit:"963Hz hufungua chakra ya taji na kukuunganisha na ulimwengu wa juu. Frikuensi ya mwamko wa kiroho. Tumia kwa tafakari ya kina.",duration:"Dakika 12-20"}
    ];

    var shCtx=null,shOsc=null,shGain=null,shCurrent=null;

    function shGridHtml(){
      return SH_FREQS.map(function(f,i){
        return '<div class="sh-tile" data-i="'+i+'">'+
          '<span class="sh-tile-emoji">'+f.emoji+'</span>'+
          '<div class="sh-tile-freq">'+f.hz+'</div>'+
          '<div class="sh-tile-hz">Hz</div>'+
          '<div class="sh-tile-name">'+f.name+'</div>'+
          '<div class="sh-tile-tag">'+f.tag+'</div>'+
        '</div>';
      }).join('');
    }
    $("#shGrid").html(shGridHtml());

    function shInitCtx(){
      if(!shCtx){
        var AC=window.AudioContext||window.webkitAudioContext;
        if(!AC){ alert("Browser yako haisaidii Web Audio. Tumia Chrome au Safari ya kisasa."); return false; }
        shCtx=new AC();
      }
      if(shCtx.state==="suspended"){ shCtx.resume(); }
      return true;
    }

    function shStop(){
      if(shOsc){
        try{
          var now=shCtx.currentTime;
          shGain.gain.cancelScheduledValues(now);
          shGain.gain.setValueAtTime(shGain.gain.value,now);
          shGain.gain.linearRampToValueAtTime(0,now+0.6);
          shOsc.stop(now+0.65);
        }catch(e){}
        shOsc=null; shGain=null;
      }
      shCurrent=null;
      $(".sh-tile").removeClass("playing");
      $("#shNowPlaying").removeClass("active");
    }

    /* Fully release the AudioContext when leaving the page (Safari leaks
       AudioContexts otherwise). Called from beforeunload below. */
    function shDispose(){
      shStop();
      if(shCtx && shCtx.state!=="closed"){
        try{ shCtx.close(); }catch(e){}
      }
      shCtx=null;
    }

    function shPlay(idx){
      if(!shInitCtx()) return;
      if(shCurrent===idx){ shStop(); return; }
      if(shOsc){ shStop(); }
      var f=SH_FREQS[idx];
      shOsc=shCtx.createOscillator();
      shGain=shCtx.createGain();
      shOsc.type="sine";
      shOsc.frequency.setValueAtTime(f.hz,shCtx.currentTime);
      var vol=Math.max(0,Math.min(0.4,(parseInt($("#shVolume").val(),10)||12)/100));
      shGain.gain.setValueAtTime(0,shCtx.currentTime);
      shGain.gain.linearRampToValueAtTime(vol,shCtx.currentTime+0.8);
      shOsc.connect(shGain).connect(shCtx.destination);
      shOsc.start();
      shCurrent=idx;
      $(".sh-tile").removeClass("playing");
      $('.sh-tile[data-i="'+idx+'"]').addClass("playing");
      $("#shNpFreq").text(f.hz+" Hz");
      $("#shNpName").text(f.emoji+" "+f.name);
      $("#shNowPlaying").addClass("active");
      var html='<div class="sh-detail-card">'+
        '<div class="sh-detail-head">'+
          '<div class="sh-detail-emoji">'+f.emoji+'</div>'+
          '<div class="sh-detail-info">'+
            '<div class="sh-detail-freq">'+f.hz+' Hz</div>'+
            '<div class="sh-detail-name">'+f.name+'</div>'+
            '<div class="sh-detail-tag">'+f.chakra+'</div>'+
          '</div>'+
        '</div>'+
        '<div class="sh-detail-block">'+
          '<div class="sh-detail-block-title">\uD83C\uDF3F Faida</div>'+
          '<p>'+f.benefit+'</p>'+
        '</div>'+
        '<div class="sh-detail-block">'+
          '<div class="sh-detail-block-title">\u23F1\uFE0F Muda Uliopendekezwa</div>'+
          '<p>'+f.duration+' \u{2014} pumua kwa kina, sikia mwili wako ukijibu.</p>'+
        '</div>'+
      '</div>';
      $("#shDetail").html(html);
    }

    $("#shGrid").on("click",".sh-tile",function(){
      var i=parseInt($(this).data("i"),10);
      shPlay(i);
    });

    $("#shStop").on("click",shStop);

    $("#shVolume").on("input",function(){
      if(shGain && shCtx){
        var vol=Math.max(0,Math.min(0.4,parseInt($(this).val(),10)/100));
        shGain.gain.setValueAtTime(vol,shCtx.currentTime);
      }
    });

    // Stop audio if user navigates away; also release AudioContext on unload
    $(window).on("beforeunload pagehide",shDispose);
    $(document).on("visibilitychange",function(){ if(document.hidden) shStop(); });
  }
});
