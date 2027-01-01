# Une los archivos en un solo index.html: python3 build.py
import base64,os,re
s=open('index.html',encoding='utf-8').read()
s=re.sub(r'<script src="([a-z0-9]+\.js)"></script>',lambda m:'<script>\n'+open(m[1],encoding='utf-8').read()+'</script>\n',s)
s=re.sub(r'src="(intro\d\.jpg)"',lambda m:'src="data:image/jpeg;base64,'+base64.b64encode(open(m[1],'rb').read()).decode()+'"',s)
os.makedirs('dist',exist_ok=True);open('dist/index.html','w',encoding='utf-8').write(s)
