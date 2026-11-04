package com.spacium.geometry;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spacium.furniture.GlbInspector;
import org.junit.jupiter.api.Test;
import java.nio.file.*;
import static org.junit.jupiter.api.Assertions.*;
class BundledFurnitureTest {
 @Test void allDownloadedMeshesAndEmbeddedTexturesParseWithRealBounds()throws Exception{var json=new ObjectMapper();var root=Path.of("assets/bundled");var manifest=json.readTree(Files.readAllBytes(root.resolve("manifest.json")));assertEquals(10,manifest.size());for(var asset:manifest){var info=new GlbInspector(json).inspect(Files.readAllBytes(root.resolve(asset.path("modelFile").asText())),26214400);assertTrue(info.triangles()>12,asset.path("name").asText());assertTrue(info.textures()>0);assertTrue(info.nativeDimensionsMm().width()>0);System.out.println("VERIFIED_GLB "+asset.path("name").asText()+" "+info.nativeDimensionsMm()+" triangles="+info.triangles()+" images="+info.textures());}}
}
