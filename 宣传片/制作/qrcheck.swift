import Foundation
import CoreImage
let fileURL = URL(fileURLWithPath: CommandLine.arguments[1])
guard let image = CIImage(contentsOf: fileURL), let detector = CIDetector(ofType: CIDetectorTypeQRCode, context: CIContext(options:[.useSoftwareRenderer:true]), options: [CIDetectorAccuracy:CIDetectorAccuracyHigh]) else { exit(1) }
let decoded = detector.features(in:image).compactMap{($0 as? CIQRCodeFeature)?.messageString}
print(decoded)
if !decoded.contains("https://luyi210.github.io/huishenglu/"){exit(2)}
