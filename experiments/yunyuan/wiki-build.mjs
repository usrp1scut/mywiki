import {load} from 'cheerio'

// Carry over the Wiki's actual head, including canonical/locale links and
// both sets of feeds. Its React runtime and global theme belong to inner pages.
export function integrate(template,rendered,{recent,navbar}){
  const wiki=load(rendered)
  const $=load(template)
  const head=wiki('head').children('title,meta[name="description"],meta[name="robots"],meta[property^="og:"],meta[name^="twitter:"],link[rel="canonical"],link[rel="alternate"],link[rel="icon"],script[type="application/ld+json"]')
  if(!head.filter('link[rel=canonical]').length)throw Error('Missing Wiki homepage canonical')
  $('head title,head link[rel=icon]').remove()
  $('head').prepend(wiki.html(head.removeAttr('data-rh')))
  $('html').attr('data-wiki','true')
  $('.tour').append('<a id="siteMenu" href="/directory" aria-haspopup="dialog" aria-label="全站导航">全站<i data-icon="fold"></i></a>')
  $('.western').append('<a id="classicHome" href="/directory"><i data-icon="book" aria-hidden="true"></i>原版首页</a>')
  $('#searchAgain').before('<a id="openWiki" hidden></a>')
  $('#atlas').attr('aria-label','游览十景与全站导航')
  $('#map').attr('aria-label','咫尺云园与全站导航').removeAttr('aria-labelledby')
  $('#mapTitle').replaceWith(
    '<div class="mapModes"><button id="scenesTab" aria-controls="destinations" aria-pressed="true">云园十景</button>'+
    '<button id="siteTab" aria-controls="siteLinks" aria-pressed="false">全站导航</button></div>')
  $('#map').append('<section id="siteLinks" hidden><div class="siteRoutes"></div><div class="directoryLinks"></div></section>')
  const link=(url,label)=>$('<a>').attr('href',url).text(label)
  for(const item of navbar.flatMap(n=>n.items||[n])){
    const url=item.to?'/'+item.to.replace(/^\//,''):item.href
    $('.siteRoutes').append(link(url,item.label))
  }
  for(const [href,text] of [['/directory','原版首页'],['/directory#skill-tree','技能树'],['/directory#daily-poetry','今日诗词'],['/search','全站搜索']]){
    $('.directoryLinks').append(link(href,text))
  }
  for(const [label,url,posts] of [['精选实战','/blog',recent.featuredPosts.slice(0,3)],['开源周报','/weekly',recent.recentWeekly]]){
    if(!posts.length)continue
    const heading=$('<h3>').text(label).append(link(url,'查看全部'))
    const list=$('<ul>')
    for(const post of posts){
      const date=$('<time>').attr('datetime',post.date).text(post.date)
      const name=post.title.replace(/^GitHub Trending 周报[：:]/,'').replace(/（\d{4}-\d{2}-\d{2}）$/,'')
      const title=$('<span>').text(name)
      list.append($('<li>').append(link(post.permalink,'').attr('title',post.title).append(title,date)))
    }
    $('#siteLinks').append(heading,list)
  }
  const fallback=$('<section id="homeFallback">').append(
    $('<h1>').text(wiki('title').text()),$('<p>').text(wiki('meta[name="description"]').attr('content')),
    $('.siteRoutes').clone(),$('.directoryLinks').clone())
  $('noscript').replaceWith('<noscript><style>body{overflow:auto}body>:not(noscript,#homeFallback){display:none!important}</style>'+$.html(fallback)+'</noscript>')
  return $.html()
}
