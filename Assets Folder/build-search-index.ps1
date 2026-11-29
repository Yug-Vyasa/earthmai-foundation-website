# =====================================================================
#  Earthmai Foundation - site search index builder
#  Reads the website's own pages and writes
#  "Assets Folder\earthmai-search-index.js", which the header search uses.
#  The search can only ever find what this script finds on the site.
#
#  Re-run it whenever page content changes (from the website folder):
#    powershell -ExecutionPolicy Bypass -File ".\Assets Folder\build-search-index.ps1"
# =====================================================================
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$utf8 = New-Object System.Text.UTF8Encoding $false
$ellipsis = [string][char]0x2026

function Read-Page([string]$file) { [IO.File]::ReadAllText((Join-Path $root $file), $utf8) }

function Get-PlainText([string]$h) {
  $t = [regex]::Replace($h, '(?is)<(script|style|svg|template|button)\b.*?</\1>', ' ')
  $t = [regex]::Replace($t, '(?s)<[^>]+>', ' ')
  $t = [System.Net.WebUtility]::HtmlDecode($t)
  $t = $t -replace '\\"', '"'
  return ($t -replace '\s+', ' ').Trim()
}
function Get-Clip([string]$s, [int]$n = 170) {
  if ($s.Length -le $n) { return $s }
  $cut = $s.Substring(0, $n)
  $sp = $cut.LastIndexOf(' ')
  if ($sp -gt 100) { $cut = $cut.Substring(0, $sp) }
  return $cut.TrimEnd(',', ' ', '.') + $ellipsis
}
function Get-Field([string]$body, [string]$key) {
  $m = [regex]::Match($body, '\b' + $key + '\s*:\s*"((?:[^"\\]|\\.)*)"')
  if ($m.Success) { return (Get-PlainText $m.Groups[1].Value) } else { return '' }
}
function Get-Array([string]$src, [string]$name) {
  $m = [regex]::Match($src, '(?s)const ' + $name + '\s*=\s*[\[\{](.*?)\n\s*[\]\}];')
  return $m.Groups[1].Value
}

$entries = New-Object System.Collections.Generic.List[object]
$seen = @{}
function Add-Entry($type, $title, $page, $url, $snip, $kw = '') {
  if (-not $title -or $title.Length -lt 2) { return }
  $key = "$page|$title".ToLower()
  if ($seen.ContainsKey($key)) { return }
  $seen[$key] = 1
  $entries.Add([ordered]@{ y = $type; t = $title; p = $page; u = $url; s = $snip; k = $kw })
}
function Get-FindUrl([string]$base, [string]$text, [string]$anchor) {
  $sep = '?'; if ($base.Contains('?')) { $sep = '&' }
  $u = $base + $sep + 'find=' + [uri]::EscapeDataString($text)
  if ($anchor) { $u += '#' + $anchor }
  return $u
}

# headings that are placeholders or hidden status messages, not content
$skipHeadings = '^\[ ?Month|^Thanks, your message'

# ---------- 1. pages + every heading inside <main> ----------
# (runs after the data entries in section 2, so e.g. a trustee's name is kept
#  as a "Person" result rather than as a plain heading)
$pages = [ordered]@{
  'index'          = @('Home', 'home earthmai foundation ngo mumbai environment education wellness community')
  'about'          = @('About Us', 'about story mission vision trustees founders team history')
  'what-we-do'     = @('What We Do', 'programmes pillars environment education wellness yoga beach cleanup')
  'campaign-tree-planting' = @('Tree Planting & Nature Restoration', 'campaign tree plantation drive saplings bhandup sanpada navi mumbai exponentia world environment day maintenance')
  'campaign-beach-cleanups' = @('Beach & Coastal Cleanups', 'campaign beach cleanup clean-up girgaon dadar chowpatty powai lake plastic waste kg')
  'campaign-learning'      = @('Learning & Digital Literacy', 'campaign learning education digital literacy e-shram registration poster competition road safety rally cyber fraud')
  'campaigns'      = @('Campaigns', 'campaigns tree planting mangrove beach coastal cleanup learning digital literacy approach join act learn continue')
  'get-involved'   = @('Get Involved', 'volunteer csr corporate partnership donate donation donor')
  'volunteer'      = @('Volunteer', 'volunteer form register sign up join apply')
  'events'         = @('Events', 'events calendar upcoming drives workshops webinar schedule')
  'gallery'        = @('Gallery', 'gallery photos pictures videos moments')
  'showcase'       = @('Earthzoe Showcase', 'earthzoe showcase score points submit impact story verified')
  'blog'           = @('Blog', 'blog stories articles news posts')
  'annual-reports' = @('Annual Reports', 'annual reports financial pdf audit 80g 12a impact')
  'faq'            = @('FAQs', 'faq questions help answers 80g receipt tax')
  'contact'        = @('Contact', 'contact phone number email address office hours location map whatsapp')
}
$indexPages = { foreach ($name in $pages.Keys) {
  $label = $pages[$name][0]; $file = "$name.html"
  $html = Read-Page $file
  $title = Get-PlainText ([regex]::Match($html, '(?is)<title>(.*?)</title>').Groups[1].Value)
  $desc = Get-PlainText ([regex]::Match($html, '(?is)<meta\s+name="description"\s+content="([^"]*)"').Groups[1].Value)
  Add-Entry 'Page' $label $label $file (Get-Clip $(if ($desc) { $desc } else { $title })) $pages[$name][1]

  $mm = [regex]::Match($html, '(?is)<main\b[^>]*>(.*)</main>')
  $main = if ($mm.Success) { $mm.Groups[1].Value } else { $html }
  $main = [regex]::Replace($main, '(?is)<(script|style|template)\b.*?</\1>', ' ')
  $hs = [regex]::Matches($main, '(?is)<h([1-4])\b[^>]*>(.*?)</h\1>')
  for ($i = 0; $i -lt $hs.Count; $i++) {
    $h = $hs[$i]
    $text = Get-PlainText $h.Groups[2].Value
    if ($text.Length -lt 3 -or $text.Contains('${') -or $text -match $skipHeadings) { continue }
    $type = 'Section'
    if ($name -eq 'faq' -and $h.Groups[1].Value -eq '4') { $type = 'FAQ' }
    # jump target: the enclosing <details> for FAQ questions, else the enclosing <section>/<article>
    $before = $main.Substring(0, $h.Index)
    $tagRx = if ($type -eq 'FAQ') { 'details' } else { 'section|article' }
    $ids = [regex]::Matches($before, '(?is)<(' + $tagRx + ')\b[^>]*?\bid="([^"]+)"')
    $anchor = ''
    if ($ids.Count) {
      $last = $ids[$ids.Count - 1]
      # only use it if that element is still open at the heading
      $tag = $last.Groups[1].Value
      $tail = $before.Substring($last.Index)
      $opens = [regex]::Matches($tail, '(?i)<' + $tag + '\b').Count
      $closes = [regex]::Matches($tail, '(?i)</' + $tag + '>').Count
      if ($opens -gt $closes) { $anchor = $last.Groups[2].Value }
    }
    $from = $h.Index + $h.Length
    $to = if ($i + 1 -lt $hs.Count) { $hs[$i + 1].Index } else { $main.Length }
    $to = [Math]::Min($to, $from + 2500)
    $chunk = $main.Substring($from, [Math]::Max(0, $to - $from))
    # drop small UI labels (mono captions, hints, chips, counters) so the excerpt reads as prose
    $chunk = [regex]::Replace($chunk, '(?is)<(span|small|em|b|i|div)\b[^>]*class="[^"]*\b(mono|flip-hint|hint|tag|chip|stat-chip|kicker|num|lbl|cap|back-top|back-foot|ph-label|ph-name)\b[^"]*"[^>]*>.*?</\1>', ' ')
    $snip = Get-Clip (Get-PlainText $chunk)
    if ($type -eq 'FAQ' -and $anchor) { $url = "faq.html#$anchor" } else { $url = Get-FindUrl $file $text $anchor }
    Add-Entry $type $text $label $url $snip
  }
} }

# ---------- 2. content that the pages build from JavaScript data ----------
# gallery cards
$block = Get-Array (Read-Page 'gallery.html') 'ITEMS'
foreach ($o in [regex]::Matches($block, '(?s)\{\s*id:\s*"([^"]+)"(.*?)(?=\{\s*id:\s*"|\z)')) {
  $b = $o.Groups[2].Value
  $snip = Get-Clip ((Get-Field $b 'caption') + ' - ' + (Get-Field $b 'text'))
  Add-Entry 'Gallery' (Get-Field $b 'title') 'Gallery' ('gallery.html?item=' + $o.Groups[1].Value) $snip ((Get-Field $b 'story') + ' ' + (Get-Field $b 'where') + ' ' + (Get-Field $b 'kicker'))
}
# events
$block = Get-Array (Read-Page 'events.html') 'EVENTS'
foreach ($o in [regex]::Matches($block, '(?s)\{\s*id:\s*"([^"]+)"(.*?)(?=\{\s*id:\s*"|\z)')) {
  $b = $o.Groups[2].Value
  $date = Get-Field $b 'date'
  try { $date = ([datetime]::ParseExact($date, 'yyyy-MM-dd', $null)).ToString('d MMM yyyy') } catch {}
  $snip = (@((Get-Field $b 'tag'), (Get-Field $b 'place'), $date) | Where-Object { $_ }) -join ' - '
  Add-Entry 'Event' (Get-Field $b 'title') 'Events' ('events.html?event=' + $o.Groups[1].Value) $snip ((Get-Field $b 'short') + ' ' + (Get-Field $b 'assembly'))
}
# blog articles
$block = Get-Array (Read-Page 'blog-post.html') 'POSTS'
foreach ($o in [regex]::Matches($block, '(?s)\{\s*id:\s*"([^"]+)"(.*?)(?=\{\s*id:\s*"|\z)')) {
  $b = $o.Groups[2].Value
  $para = [regex]::Match($b, '(?s)paragraphs:\s*\[\s*"((?:[^"\\]|\\.)*)"').Groups[1].Value
  Add-Entry 'Blog' (Get-Field $b 'title') 'Blog' ('blog-post.html?post=' + $o.Groups[1].Value) (Get-Clip (Get-PlainText $para)) ((Get-Field $b 'kicker') + ' ' + (Get-Field $b 'place') + ' ' + (Get-Field $b 'by'))
}
# showcase stories
$block = Get-Array (Read-Page 'showcase.html') 'STORIES'
foreach ($o in [regex]::Matches($block, '(?s)\{\s*cat:\s*"([^"]+)"(.*?)(?=\{\s*cat:\s*"|\z)')) {
  $b = $o.Groups[2].Value; $t = Get-Field $b 'title'
  $snip = 'by ' + (Get-Field $b 'by') + ', ' + (Get-Field $b 'city') + ' - ' + (Get-Field $b 'qty')
  Add-Entry 'Story' $t 'Earthzoe Showcase' (Get-FindUrl ('showcase.html?cat=' + $o.Groups[1].Value) $t '') $snip (Get-Field $b 'place')
}
# trustees
$block = Get-Array (Read-Page 'about.html') 'trustees'
foreach ($o in [regex]::Matches($block, '(?s)\{\s*name:\s*"([^"]+)"(.*?)(?=\{\s*name:|\z)')) {
  $n = $o.Groups[1].Value; $role = Get-Field $o.Groups[2].Value 'role'
  Add-Entry 'Person' $n 'About Us' (Get-FindUrl 'about.html' $n 'trusteeGrid') "$role, Earthmai Foundation" 'trustee founder team board'
}
# annual reports
$block = Get-Array (Read-Page 'report.html') 'REPORTS'
foreach ($o in [regex]::Matches($block, '(?s)\b(\d{4}):\s*\{(.*?)(?=\b\d{4}:\s*\{|\z)')) {
  $b = $o.Groups[2].Value
  $snip = (@((Get-Field $b 'subtitle'), (Get-Field $b 'focus')) | Where-Object { $_ }) -join ' - '
  Add-Entry 'Report' ((Get-Field $b 'title') + ' (' + $o.Groups[1].Value + ')') 'Annual Reports' ('report.html?year=' + $o.Groups[1].Value) $snip 'annual report'
}

# now the pages and their headings (section 1)
. $indexPages

# ---------- 3. write the index ----------
$json = ConvertTo-Json -InputObject $entries.ToArray() -Compress -Depth 4
$out = "/* Earthmai Foundation - site search index. GENERATED by build-search-index.ps1; do not edit by hand. */`nwindow.EARTHMAI_SEARCH = $json;`n"
[IO.File]::WriteAllText((Join-Path $root 'Assets Folder\earthmai-search-index.js'), $out, $utf8)
"Search index written: $($entries.Count) entries"
$entries | Group-Object { $_.y } | ForEach-Object { "  {0,-8} {1}" -f $_.Name, $_.Count }
