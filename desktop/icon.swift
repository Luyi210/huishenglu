// Draw the app's envelope and sun with Core Graphics, at each output size.
// No source graphics or network requests are needed at package time.
import Foundation
import CoreGraphics
import ImageIO

let space = CGColorSpace(name: CGColorSpace.sRGB)!
func rgb(_ n: Int, _ alpha: CGFloat = 1) -> CGColor {
    let color = [16, 8, 0].map { CGFloat((n >> $0) & 255) / 255 }
    return CGColor(colorSpace: space, components: color + [alpha])!
}
func pt(_ x: CGFloat,_ y: CGFloat) -> CGPoint { CGPoint(x: x, y: y) }
func rounded(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ r: CGFloat) -> CGPath {
    CGPath(roundedRect: CGRect(x:x, y:y, width:w, height:h),
           cornerWidth:r, cornerHeight:r, transform:nil)
}
func polygon(_ points: [CGPoint]) -> CGPath {
    let path = CGMutablePath()
    path.addLines(between: points)
    path.closeSubpath()
    return path
}
func render(_ dst: URL,_ side: Int) throws {
    let scale = CGFloat(side)/1024
    let ctx = CGContext(data:nil, width:side, height:side, bitsPerComponent:8,
        bytesPerRow:0, space:space, bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.translateBy(x:0,y:CGFloat(side))
    ctx.scaleBy(x:scale,y:-scale)
    ctx.setLineJoin(.round)
    ctx.setLineCap(.round)
    func fill(_ path: CGPath,_ color: CGColor) {
        ctx.addPath(path); ctx.setFillColor(color); ctx.fillPath()
    }
    func line(_ path:CGPath,_ color:CGColor,_ width:CGFloat) {
        ctx.addPath(path); ctx.setStrokeColor(color); ctx.setLineWidth(width); ctx.strokePath()
    }
    func gradient(_ path: CGPath,_ from:Int,_ to:Int,_ top:CGFloat,_ bottom:CGFloat) {
        ctx.saveGState()
        ctx.addPath(path); ctx.clip()
        let g=CGGradient(colorsSpace:space, colors:[rgb(from),rgb(to)] as CFArray,locations:nil)!
        ctx.drawLinearGradient(g,start:pt(459,top),end:pt(519,bottom),options:[.drawsBeforeStartLocation,.drawsAfterEndLocation])
        ctx.restoreGState()
    }
    func shade(_ dy:CGFloat,_ blur:CGFloat,_ color:CGColor) {
        ctx.setShadow(offset:CGSize(width:0,height:-dy*scale),blur:blur*scale,color:color)
    }
    func sparkle(_ x:CGFloat,_ y:CGFloat,_ r:CGFloat,_ color:CGColor) {
        let s=CGMutablePath()
        s.move(to:pt(x,y-r))
        s.addQuadCurve(to:pt(x+r*0.82,y),control:pt(x+r*0.12,y-r*0.12))
        s.addQuadCurve(to:pt(x,y+r),control:pt(x+r*0.12,y+r*0.12))
        s.addQuadCurve(to:pt(x-r*0.82,y),control:pt(x-r*0.12,y+r*0.12))
        s.addQuadCurve(to:pt(x,y-r),control:pt(x-r*0.12,y-r*0.12))
        fill(s,color)
    }
    let base=rounded(100,100,824,824,189)
    ctx.saveGState()
    shade(13,25,rgb(0x0f1b4d,0.32))
    fill(base,rgb(0x1637b6))
    ctx.restoreGState()
    gradient(base,0x477aff,0x1037c0,104,890)
    line(rounded(103,103,818,818,186),rgb(0x95c9ff,0.58),5)
    let white=rgb(0xfff9e4), navy=rgb(0x142455)
    sparkle(229,321,47,rgb(0xffdd52))
    sparkle(275,248,21,white)
    sparkle(784,264,39,white)
    sparkle(832,324,17,rgb(0xffd544))
    ctx.saveGState()
    ctx.translateBy(x:512,y:516); ctx.rotate(by:-0.136); ctx.translateBy(x:-512,y:-516)
    // An open red envelope, tilted just enough for the stamp to read.
    let envelope=CGMutablePath()
    envelope.move(to:pt(201,457))
    envelope.addLine(to:pt(471,254))
    envelope.addQuadCurve(to:pt(553,254),control:pt(512,219))
    envelope.addLine(to:pt(823,457))
    envelope.addLine(to:pt(823,765))
    envelope.addQuadCurve(to:pt(795,794),control:pt(823,794))
    envelope.addLine(to:pt(229,794))
    envelope.addQuadCurve(to:pt(201,765),control:pt(201,794))
    envelope.closeSubpath()
    ctx.saveGState()
    shade(19,26,rgb(0x0b1962,0.6))
    fill(envelope,rgb(0xf94a31))
    ctx.restoreGState()
    gradient(envelope,0xffac81,0xda3127,280,510)
    ctx.saveGState()
    ctx.translateBy(x:512,y:449);ctx.rotate(by:0.058);ctx.translateBy(x:-512,y:-449)
    let paper=rounded(262,293,500,394,26)
    ctx.saveGState()
    shade(3,16,rgb(0x792007,0.35))
    fill(paper,white)
    ctx.restoreGState()
    gradient(paper,0xfffdf2,0xffedc8,310,600)
    if side >= 48 {
        ctx.saveGState()
        ctx.addPath(rounded(285,315,454,18,8));ctx.clip()
        for i in 0...14 {
            let x=CGFloat(287+i*32)
            fill(polygon([pt(x,334),pt(x+13,313),pt(x+33,313),pt(x+20,334)]),rgb(i%2==0 ? 0xff533c:0x2455db))
        }
        ctx.restoreGState()
    }
    let marks=rgb(0x3057cc)
    fill(rounded(333,372,358,26,13),marks)
    fill(rounded(333,432,245,26,13),marks)
    ctx.restoreGState()
    ctx.saveGState()
    ctx.addPath(envelope); ctx.clip()
    fill(polygon([pt(201,457),pt(512,642),pt(823,457),pt(823,798),pt(201,798)]),rgb(0xff8857))
    fill(polygon([pt(201,457),pt(204,799),pt(512,639)]),rgb(0xff7045))
    let flap=polygon([pt(189,791),pt(512,584),pt(843,791),pt(843,819),pt(189,819)])
    line(flap,rgb(0xbd2c25,0.43),12)
    gradient(flap,0xff6544,0xf73e28,606,794)
    ctx.restoreGState()
    ctx.translateBy(x:512,y:610)
    ctx.rotate(by:0.24)
    let radius:CGFloat = side <= 32 ? 184 : 149
    let n = side <= 32 ? 20 : 28
    let sun=polygon((0..<n).map { i -> CGPoint in
        let angle=CGFloat(i) * 2 * .pi / CGFloat(n)
        let r=radius*(i%2==0 ? 1 : 0.816)
        return pt(r*sin(angle),-r*cos(angle))
    })
    ctx.saveGState()
    shade(6,7,rgb(0x9e2b0b,0.42))
    line(sun,white,18)
    ctx.restoreGState()
    gradient(sun,0xffec67,0xffc623,-132,126)
    let eye:CGFloat = side <= 32 ? 15 : 11
    for x:CGFloat in [-34,34] {
        fill(rounded(x-eye,-48,2*eye,52,eye),navy)
    }
    let smile=CGMutablePath()
    smile.move(to:pt(-54,27))
    smile.addCurve(to:pt(54,27),control1:pt(-35,76),control2:pt(35,76))
    line(smile,navy,side<=32 ? 24:15)
    ctx.restoreGState()

    guard let image=ctx.makeImage(),let writer=CGImageDestinationCreateWithURL(dst as CFURL,"public.png" as CFString,1,nil) else {
        throw CocoaError(.fileWriteUnknown)
    }
    CGImageDestinationAddImage(writer,image,nil)
    guard CGImageDestinationFinalize(writer) else { throw CocoaError(.fileWriteUnknown) }
}
let dir=URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
for point in [16,32,128,256,512] {
    for factor in [1,2] {
        let name="icon_\(point)x\(point)"+(factor==2 ? "@2x" : "")+".png"
        try render(dir.appendingPathComponent(name),point*factor)
    }
}
