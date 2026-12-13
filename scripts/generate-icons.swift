// Genera los iconos de NoTube: botón de play rojo con auriculares azul oscuro,
// sin fondo y al máximo tamaño. Se dibuja con CoreGraphics en sRGB (el renderizador
// SVG de macOS altera los colores, por eso no se parte de un SVG).
//
// Uso (solo macOS):
//   swift scripts/generate-icons.swift assets/images [directorio_vistas_previas]
//
// Genera en el directorio de salida:
//   icon.png            icono clásico (logo a lienzo completo, fondo transparente)
//   adaptive-icon.png   primer plano del icono adaptativo (cabe en la máscara circular)
//   monochrome-icon.png silueta para los iconos temáticos de Android 13+
//   splash-icon.png     logo de la pantalla de carga
// Si se indica un directorio de vistas previas, también simula el launcher claro/oscuro,
// el icono temático y la pantalla de carga oscura.
//
// El icono de notificación es un vector aparte:
//   modules/nou-tube-view/android/src/main/res/drawable/icon.xml
import AppKit
import CoreGraphics

let size = 1024
let outDir = URL(fileURLWithPath: CommandLine.arguments[1]).path
let previewDir: String? = CommandLine.arguments.count > 2 ? URL(fileURLWithPath: CommandLine.arguments[2]).path : nil
let srgb = CGColorSpace(name: CGColorSpace.sRGB)!

func color(_ hex: UInt32, _ alpha: CGFloat = 1) -> CGColor {
    let r = CGFloat((hex >> 16) & 0xFF) / 255
    let g = CGFloat((hex >> 8) & 0xFF) / 255
    let b = CGFloat(hex & 0xFF) / 255
    return CGColor(colorSpace: srgb, components: [r, g, b, alpha])!
}

let white = color(0xFFFFFF)
let red = color(0xFF0000)
let redDark = color(0xDD0000)
// Auriculares azul oscuro con contorno casi negro.
let phoneLight = color(0x2449A8)
let phoneDark = color(0x16306F)
let outline = color(0x1A1A1A)
let cushion = color(0x0D1B3E)
let outlineWidth: CGFloat = 12

// Geometría de diseño en un lienzo 1024 con el eje Y hacia abajo.
let rect = CGRect(x: 222, y: 380, width: 580, height: 410)
let rectRadius: CGFloat = 118
let triangle = [CGPoint(x: 452, y: 495), CGPoint(x: 452, y: 675), CGPoint(x: 612, y: 585)]
let bandStart = CGPoint(x: 196, y: 560), bandEnd = CGPoint(x: 828, y: 560)
let bandC1 = CGPoint(x: 196, y: 150), bandC2 = CGPoint(x: 828, y: 150)
let bandWidth: CGFloat = 54
let cupSize = CGSize(width: 112, height: 230)
let cupRadius: CGFloat = 50
let cupY: CGFloat = 478
let cupLeftX = rect.minX - cupSize.width / 2 - 14
let cupRightX = rect.maxX - cupSize.width / 2 + 14

// Caja del conjunto (con contorno) para centrarlo: la diadema alcanza y = 252.5 en su punto más alto.
let bandTop: CGFloat = 0.25 * bandStart.y + 0.75 * bandC1.y - bandWidth / 2 - outlineWidth
let box = CGRect(x: cupLeftX - outlineWidth, y: bandTop,
                 width: (cupRightX + cupSize.width + outlineWidth) - (cupLeftX - outlineWidth),
                 height: rect.maxY - bandTop)
let designCenter = CGPoint(x: box.midX, y: box.midY)

func roundedRect(_ r: CGRect, _ radius: CGFloat) -> CGPath {
    CGPath(roundedRect: r, cornerWidth: radius, cornerHeight: radius, transform: nil)
}

func trianglePath() -> CGPath {
    let p = CGMutablePath()
    p.addLines(between: triangle)
    p.closeSubpath()
    return p
}

func bandPath() -> CGPath {
    let p = CGMutablePath()
    p.move(to: bandStart)
    p.addCurve(to: bandEnd, control1: bandC1, control2: bandC2)
    return p
}

func cupRects(inset: CGFloat = 0) -> [CGRect] {
    [cupLeftX, cupRightX].map {
        CGRect(x: $0, y: cupY, width: cupSize.width, height: cupSize.height).insetBy(dx: inset, dy: inset)
    }
}

func fillWithVerticalGradient(_ ctx: CGContext, _ path: CGPath, _ top: CGColor, _ bottom: CGColor) {
    ctx.saveGState()
    ctx.addPath(path)
    ctx.clip()
    let bounds = path.boundingBox
    let gradient = CGGradient(colorsSpace: srgb, colors: [top, bottom] as CFArray, locations: [0, 1])!
    ctx.drawLinearGradient(gradient, start: CGPoint(x: 0, y: bounds.minY), end: CGPoint(x: 0, y: bounds.maxY), options: [])
    ctx.restoreGState()
}

enum Variant { case color, mono }

func drawLogo(_ ctx: CGContext, scale: CGFloat, variant: Variant) {
    ctx.saveGState()
    ctx.translateBy(x: 512, y: 512)
    ctx.scaleBy(x: scale, y: scale)
    ctx.translateBy(x: -designCenter.x, y: -designCenter.y)
    ctx.setLineCap(.round)
    ctx.setLineJoin(.round)

    if variant == .color {
        // Diadema: contorno oscuro y relleno plateado.
        ctx.addPath(bandPath())
        ctx.setStrokeColor(outline)
        ctx.setLineWidth(bandWidth + 2 * outlineWidth)
        ctx.strokePath()
        let bandFill = bandPath().copy(strokingWithWidth: bandWidth, lineCap: .round, lineJoin: .round, miterLimit: 10)
        fillWithVerticalGradient(ctx, bandFill, phoneLight, phoneDark)

        // Botón rojo.
        fillWithVerticalGradient(ctx, roundedRect(rect, rectRadius), red, redDark)

        // Triángulo de play con esquinas redondeadas.
        ctx.setFillColor(white)
        ctx.setStrokeColor(white)
        ctx.setLineWidth(40)
        ctx.addPath(trianglePath())
        ctx.drawPath(using: .fillStroke)

        // Almohadillas: contorno, carcasa plateada y cojín oscuro.
        ctx.setFillColor(outline)
        for r in cupRects(inset: -outlineWidth) { ctx.addPath(roundedRect(r, cupRadius + outlineWidth)) }
        ctx.fillPath()
        for r in cupRects() { fillWithVerticalGradient(ctx, roundedRect(r, cupRadius), phoneLight, phoneDark) }
        ctx.setFillColor(cushion)
        for r in cupRects(inset: 24) { ctx.addPath(roundedRect(r, cupRadius - 24)) }
        ctx.fillPath()
    } else {
        // Silueta de un color: Android solo usa el canal alfa.
        ctx.setFillColor(white)
        ctx.setStrokeColor(white)
        ctx.addPath(bandPath())
        ctx.setLineWidth(bandWidth)
        ctx.strokePath()
        ctx.addPath(roundedRect(rect, rectRadius))
        ctx.fillPath()

        ctx.saveGState()
        ctx.setBlendMode(.clear)
        ctx.setLineWidth(40)
        ctx.addPath(trianglePath())
        ctx.drawPath(using: .fillStroke)
        for r in cupRects(inset: -22) { ctx.addPath(roundedRect(r, cupRadius + 22)) }
        ctx.fillPath()
        ctx.restoreGState()

        for r in cupRects() { ctx.addPath(roundedRect(r, cupRadius)) }
        ctx.fillPath()
    }

    ctx.restoreGState()
}

enum Background { case none, solid(CGColor), circle(CGColor, CGColor?) }

func render(_ name: String, scale: CGFloat, variant: Variant, background: Background) {
    let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0, space: srgb,
                        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.translateBy(x: 0, y: CGFloat(size))
    ctx.scaleBy(x: 1, y: -1)
    ctx.interpolationQuality = .high

    let full = CGRect(x: 0, y: 0, width: size, height: size)
    switch background {
    case .none:
        drawLogo(ctx, scale: scale, variant: variant)
    case .solid(let c):
        ctx.setFillColor(c)
        ctx.fill(full)
        drawLogo(ctx, scale: scale, variant: variant)
    case .circle(let outer, let inner):
        // Simula la máscara circular del launcher: zona visible = 72/108 del lienzo.
        ctx.setFillColor(outer)
        ctx.fill(full)
        let visible = full.insetBy(dx: CGFloat(size) * 18 / 108, dy: CGFloat(size) * 18 / 108)
        if let inner {
            ctx.setFillColor(inner)
            ctx.fillEllipse(in: visible)
        }
        let layer = CGLayer(ctx, size: full.size, auxiliaryInfo: nil)!
        drawLogo(layer.context!, scale: scale, variant: variant)
        ctx.saveGState()
        ctx.addEllipse(in: visible)
        ctx.clip()
        ctx.draw(layer, in: full)
        ctx.restoreGState()
    }

    let rep = NSBitmapImageRep(cgImage: ctx.makeImage()!)
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: name.hasPrefix("/") ? "\(name).png" : "\(outDir)/\(name).png"))
}

// Escala máxima para el icono clásico: el conjunto ocupa casi todo el lienzo.
let fullScale = (CGFloat(size) - 20) / box.width
// Escala máxima para el icono adaptativo sin que la máscara circular recorte nada
// (comprobado píxel a píxel: a partir de 0.84 se cortan las almohadillas).
let adaptiveScale: CGFloat = 0.82

try FileManager.default.createDirectory(atPath: outDir, withIntermediateDirectories: true)
render("icon", scale: fullScale, variant: .color, background: .none)
render("adaptive-icon", scale: adaptiveScale, variant: .color, background: .none)
render("monochrome-icon", scale: adaptiveScale, variant: .mono, background: .none)
render("splash-icon", scale: fullScale, variant: .color, background: .none)

if let previewDir {
    try? FileManager.default.createDirectory(atPath: previewDir, withIntermediateDirectories: true)
    render("\(previewDir)/launcher-dark", scale: adaptiveScale, variant: .color, background: .circle(color(0x121212), nil))
    render("\(previewDir)/launcher-light", scale: adaptiveScale, variant: .color, background: .circle(color(0xE8EEF4), nil))
    render("\(previewDir)/mono-themed", scale: adaptiveScale, variant: .mono, background: .circle(color(0x121212), color(0x3B4B5E)))
    render("\(previewDir)/splash-dark", scale: fullScale * 0.6, variant: .color, background: .solid(color(0x27272A)))
}
print("Iconos generados en \(outDir)")
