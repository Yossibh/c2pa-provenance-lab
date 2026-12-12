from PIL import Image, ImageDraw

def ridge():
    im=Image.new('RGB',(720,420),'#efd7aa')
    d=ImageDraw.Draw(im)
    d.ellipse((432,38,574,180),fill='#e86b41')
    for y,col,offset in [(173,'#869f91',0),(217,'#386e70',54),(273,'#194b54',11),(342,'#143640',75)]:
        d.polygon([(0,420),(0,y+38)]+[(x,y+abs((x+offset)%190-95)//2) for x in range(0,721,8)]+[(720,420)],fill=col)
    return im
