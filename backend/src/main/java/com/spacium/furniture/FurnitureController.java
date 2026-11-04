package com.spacium.furniture;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.*;
import org.springframework.http.*;
import java.util.*;
import java.io.IOException;
@RestController @RequestMapping("/api/furniture")
public class FurnitureController {
 private final FurnitureAssets assets;
 public FurnitureController(FurnitureAssets assets){this.assets=assets;}
 @GetMapping public List<Furniture.View> list(){return assets.list();}
 @GetMapping("/limits") public FurnitureAssets.Limits limits(){return assets.limits();}
 @GetMapping("/{id}") public Furniture.View get(@PathVariable UUID id){return assets.get(id);}
 @PostMapping(consumes=MediaType.MULTIPART_FORM_DATA_VALUE) @ResponseStatus(HttpStatus.CREATED)
 public Furniture.View upload(@RequestPart MultipartFile file,@RequestPart Furniture.Template template,@RequestPart(required=false) MultipartFile thumbnail,@RequestPart(required=false) MultipartFile quality,@RequestPart(required=false) MultipartFile balanced,@RequestPart(required=false) MultipartFile performance)throws IOException{var variants=new LinkedHashMap<String,MultipartFile>();if(quality!=null)variants.put("quality",quality);if(balanced!=null)variants.put("balanced",balanced);if(performance!=null)variants.put("performance",performance);return assets.upload(file,template,thumbnail,variants);}
 @PutMapping("/{id}") public Furniture.View update(@PathVariable UUID id,@RequestBody Furniture.Write data){return assets.update(id,data);}
 @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void archive(@PathVariable UUID id,@RequestParam long version){assets.archive(id,version);}
 @GetMapping("/{id}/model") public ResponseEntity<Resource> model(@PathVariable UUID id)throws IOException{return deliver(id,false);}
 @GetMapping("/{id}/thumbnail") public ResponseEntity<Resource> thumbnail(@PathVariable UUID id)throws IOException{return deliver(id,true);}
 @GetMapping("/{id}/original") public ResponseEntity<Resource> original(@PathVariable UUID id){return binary(assets.original(id),true);}
 @GetMapping("/{id}/variants/{level}") public ResponseEntity<Resource> variant(@PathVariable UUID id,@PathVariable String level){return binary(assets.variant(id,level),false);}
 private ResponseEntity<Resource> binary(java.nio.file.Path path,boolean original){return ResponseEntity.ok().contentType(MediaType.parseMediaType("model/gltf-binary")).header("X-Content-Type-Options","nosniff").header("Cache-Control","private, no-store").header("Content-Disposition",(original?"attachment":"inline")+"; filename=\""+(original?"original":"render")+".glb\"").body(new FileSystemResource(path));}
 private ResponseEntity<Resource> deliver(UUID id,boolean thumb)throws IOException {var view=assets.get(id);var resource=new FileSystemResource(assets.file(id,thumb));return ResponseEntity.ok().contentType(MediaType.parseMediaType(thumb?"image/png":"model/gltf-binary")).contentLength(resource.contentLength()).header("X-Content-Type-Options","nosniff").header("Cache-Control",view.bundled()?"private, max-age=3600":"private, no-store").header("Content-Disposition","inline; filename=\""+(thumb?"thumbnail.png":"model.glb")+"\"").body(resource);}
}
