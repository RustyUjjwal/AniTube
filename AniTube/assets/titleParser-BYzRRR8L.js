var e=`
query SearchAnime($search: String, $perPage: Int) {
  Page(page: 1, perPage: $perPage) {
    media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
      id
      title {
        romaji
        english
        native
      }
      episodes
      seasonYear
      format
      status
      siteUrl
      synonyms
      coverImage {
        medium
        large
        color
      }
    }
  }
}
`,t=`
mutation SaveMediaListEntry($mediaId: Int, $progress: Int, $status: MediaListStatus) {
  SaveMediaListEntry(mediaId: $mediaId, progress: $progress, status: $status) {
    id
    mediaId
    progress
    status
  }
}
`;async function n(e,t,n,r){let i={"Content-Type":`application/json`,Accept:`application/json`};n?.trim()&&(i.Authorization=`Bearer ${n.trim()}`);let a=await fetch(`https://graphql.anilist.co`,{method:`POST`,headers:i,body:JSON.stringify({query:e,variables:t})});if(r?.allowNotFound&&a.status===404)return{};let o=await a.text().catch(()=>``),s=null;try{s=o?JSON.parse(o):null}catch{s=null}if(s?.errors?.length){if(r?.allowNotFound&&s.errors[0].status===404)return{};throw Error(s.errors[0].message||`AniList API error (HTTP ${a.status})`)}if(!a.ok)throw Error(`AniList API HTTP ${a.status}: ${o.slice(0,160)}`);if(!s?.data)throw Error(`Empty response from AniList GraphQL API`);return s.data}function r(e,t){let n=50,r=[e.title.english,e.title.romaji,...e.synonyms??[]].filter(e=>!!e).map(e=>e.toLowerCase()),i=t.searchQuery.toLowerCase(),a=t.cleanedTitle.toLowerCase();if(r.some(e=>e===i||e===a)?n+=35:r.some(e=>e.includes(a))&&(n+=20),e.format===`TV`||e.format===`ONA`?n+=10:(e.format===`MUSIC`||e.format===`SPECIAL`)&&(n-=20),t.seasonHint&&t.seasonHint>1){let e=t.seasonHint,i=RegExp(`(season\\s*${e}|${e}(nd|rd|th)\\s*season|\\bs${e}\\b)`,`i`);r.some(e=>i.test(e))&&(n+=25)}else t.seasonHint===null&&r.some(e=>/(season\s*[2-9]|[2-9](nd|rd|th)\s*season)/i.test(e))&&(n-=10);if(t.partHint&&t.partHint>1){let e=RegExp(`(part|cour)\\s*${t.partHint}`,`i`);r.some(t=>e.test(t))&&(n+=18)}return t.episodeNumber&&e.episodes&&t.episodeNumber<=e.episodes&&(n+=6),Math.max(0,Math.min(100,n))}async function i(t,i=6){let a=t.searchQuery||t.cleanedTitle;return a.trim()?((await n(e,{search:a,perPage:i})).Page?.media??[]).map(e=>({...e,matchScore:r(e,t)})).sort((e,t)=>(t.matchScore??0)-(e.matchScore??0)):[]}async function a(t,r=6){return t.trim()?(await n(e,{search:t.trim(),perPage:r})).Page?.media??[]:[]}async function o(e){let t=await n(`
query CurrentViewer {
  Viewer {
    id
    name
    siteUrl
    avatar {
      medium
    }
  }
}
`,{},e);return{id:t.Viewer.id,name:t.Viewer.name,siteUrl:t.Viewer.siteUrl,avatarUrl:t.Viewer.avatar?.medium??null}}async function s(e){let r={};try{r=await n(`
query GetMediaListEntry($mediaId: Int, $userId: Int) {
  MediaList(mediaId: $mediaId, userId: $userId) {
    id
    progress
    status
  }
}
`,{mediaId:e.mediaId,userId:e.userId},e.accessToken,{allowNotFound:!0})}catch{r={}}let i=r.MediaList?.progress??0,a=r.MediaList?.status??null,o=!r.MediaList,s=e.totalEpisodes&&e.episodeNumber>=e.totalEpisodes?`COMPLETED`:`CURRENT`;return{entryId:(await n(t,{mediaId:e.mediaId,progress:e.episodeNumber,status:s},e.accessToken)).SaveMediaListEntry.id,previousProgress:i,previousStatus:a,wasCreated:o}}async function c(e){e.wasCreated?await n(`
mutation DeleteMediaListEntry($id: Int) {
  DeleteMediaListEntry(id: $id) {
    deleted
  }
}
`,{id:e.entryId},e.accessToken):await n(t,{mediaId:e.mediaId,progress:e.previousProgress,status:e.previousStatus??`CURRENT`},e.accessToken)}function l(e){return e.title.english||e.title.romaji||e.title.native||`Unknown Title`}var u=[{regex:/\b(official\s+)?(trailer|teaser|pv\s*\d*|promotional\s+video)\b/i,reason:`Trailer or promotional video`},{regex:/\b(opening|ending|op\s*\d*|ed\s*\d*)\s*(theme|song|creditless|ver\.?|version)?\b/i,reason:`Opening or ending theme clip`},{regex:/\b(episode\s*\d+\s*preview|next\s+episode\s+preview|\bpreview\b)\b/i,reason:`Episode preview clip`},{regex:/\b(best\s+moments|highlight|compilation|recap\s+special|shorts)\b/i,reason:`Clip or compilation`}],d=/\s*[|｜\-–—]\s*(Muse\s+(Asia|India|Malaysia|Indonesia|Philippines|Vietnam|Thailand|SG)|Ani-?One(\s+(Asia|India|Thailand|Vietnam|Philippines))?|Crunchyroll(\s+Collection)?)\s*$/gi,f=/^\s*(?:【(?![^】]*(?:episode|ep\.?\s*\d|第\s*\d+\s*話))[^】]*】|\[(?![^\]]*(?:episode|ep\.?\s*\d))[^\]]*\]|\([^)]*(?:sub|dub|ani-?one|muse|official|multi)[^)]*\))\s*/gi,p=/\s*(?:【(?!(?:\s*\d{1,4}\s*】|[^】]*(?:episode|ep\.?\s*\d|第\s*\d+\s*話)))[^】]*】|\[[^\]]*(?:sub|dub|eng|english|hindi|tamil|telugu|multi|full|hd|1080p|4k|official|uncensored|muse|ani-?one|crunchyroll|cc)[^\]]*\]|\([^)]*(?:sub|dub|eng|english|hindi|multi|full|official|cc)[^)]*\))\s*/gi,m=/(?:\[|【|\()([^\]】)]*(?:english\s*sub|eng\s*sub|multi-?sub|hindi\s*dub|english\s*dub|subtitled|dual\s*audio)[^\]】)]*)(?:\]|】|\))/i,h=[{name:`Leading Bracket Episode ([Ep 04] Title)`,regex:/^(?:【|\[)\s*(?:Episode|Ep\.?)\s*0*(\d{1,4})\s*(?:】|\])\s*(.+)$/i,titleGroup:2,episodeGroup:1},{name:`Dash / Pipe + Episode N`,regex:/^(.+?)\s*(?:[-–—|｜:：]+)\s*(?:Episode|Ep\.?)\s*0*(\d{1,4})(?:\b|$)/i,titleGroup:1,episodeGroup:2},{name:`Title + Episode N (space-delimited)`,regex:/^(.+?)\s+(?:Episode|Ep\.?)\s*0*(\d{1,4})(?:\b|$)/i,titleGroup:1,episodeGroup:2},{name:`Season/Episode shorthand (S2E04 / E04)`,regex:/^(.+?)\s+(?:S\d+\s*)?E0*(\d{1,4})(?:\b|$)/i,titleGroup:1,episodeGroup:2},{name:`Hash Episode (#04)`,regex:/^(.+?)\s*(?:[-–—|｜])?\s*#0*(\d{1,4})(?:\b|$)/i,titleGroup:1,episodeGroup:2},{name:`Japanese Episode Marker (第04話)`,regex:/^(.+?)\s*第\s*0*(\d{1,4})\s*話/i,titleGroup:1,episodeGroup:2},{name:`Bracketed Episode ([04] / 【04】)`,regex:/^(.+?)\s*(?:\[|【)\s*(?:Ep\.?\s*)?0*(\d{1,4})\s*(?:\]|】)/i,titleGroup:1,episodeGroup:2},{name:`Bare Dash / Pipe Episode (Title - 04)`,regex:/^(.+?)\s*(?:[-–—|｜]+)\s*0*(\d{1,4})(?:\s*[-–—|｜:].*|\s*$)/i,titleGroup:1,episodeGroup:2}];function g(e){let t=e.trim(),n=null,r=null,i=t.match(/\b(?:Part|Cour)\s*0*(\d{1,2})\b/i);i&&(r=parseInt(i[1],10));let a=t.match(/\bSeason\s*0*(\d{1,2})\b/i),o=t.match(/\b(\d{1,2})(?:st|nd|rd|th)\s+Season\b/i),s=t.match(/\bS0*(\d{1,2})\b(?!\s*E\d)/i),c=t.match(/\s+(II|III|IV|V)$/);return a?(n=parseInt(a[1],10),t=t.replace(a[0],` `)):o?(n=parseInt(o[1],10),t=t.replace(o[0],` `)):s?(n=parseInt(s[1],10),t=t.replace(s[0],` `)):c&&(n={II:2,III:3,IV:4,V:5}[c[1]]??null,t=t.replace(c[0],` `)),t=t.replace(/\b(?:Part|Cour)\s*0*\d{1,2}\b/i,` `).replace(/\s*[-–—|｜:：]+\s*$/,``).replace(/\s{2,}/g,` `).trim(),{baseTitle:t||e.trim(),seasonHint:n,partHint:r}}function _(e){let t=e.trim(),n=t.match(m),r=n?n[1].trim():void 0;for(let e of u)if(e.regex.test(t))return{rawTitle:t,cleanedTitle:t,episodeNumber:null,seasonHint:null,partHint:null,searchQuery:``,matchedPattern:`Skipped (Non-episode)`,isNonEpisode:!0,nonEpisodeReason:e.reason,languageTag:r};let i=t,a=``;for(;a!==i;)a=i,i=i.replace(f,``).replace(d,``).replace(p,` `).trim();i=i.replace(/\s*[|｜]\s*$/,``).replace(/\s{2,}/g,` `).trim();let o=i.match(/\bS0*(\d{1,2})\s*E0*(\d{1,4})\b/i);for(let e of h){let n=i.match(e.regex);if(n){let i=n[e.titleGroup].trim(),a=parseInt(n[e.episodeGroup],10);if(!Number.isNaN(a)&&a>0){let{baseTitle:n,seasonHint:s,partHint:c}=g(i),l=s??(o?parseInt(o[1],10):null),u=[n];return l&&l>1&&u.push(`Season ${l}`),c&&c>1&&u.push(`Part ${c}`),{rawTitle:t,cleanedTitle:n,episodeNumber:a,seasonHint:l,partHint:c,searchQuery:u.join(` `).trim(),matchedPattern:e.name,isNonEpisode:!1,languageTag:r}}}}let{baseTitle:s,seasonHint:c,partHint:l}=g(i);return{rawTitle:t,cleanedTitle:s,episodeNumber:null,seasonHint:c,partHint:l,searchQuery:s,matchedPattern:`No episode marker found`,isNonEpisode:!0,nonEpisodeReason:`No episode number pattern detected in video title`,languageTag:r}}export{i as a,s as i,o as n,a as o,l as r,c as s,_ as t};