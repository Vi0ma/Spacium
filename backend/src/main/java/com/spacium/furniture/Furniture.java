package com.spacium.furniture;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry;
import java.util.*;

public final class Furniture {
 private Furniture(){}
 public record Reference(UUID assetId,Size dimensions) {}
 public record Template(String name,String category,String description,Size dimensions,ShapeGeometry.Definition proxy,long weightGrams) {}
 public record Variant(GlbInspector.Info model,long bytes,String sha256) {}
 public record Processing(GlbInspector.Info original,long originalBytes,String originalSha256,Map<String,Variant> variants,boolean renderable,String status) {}
 public record Stored(Template template,GlbInspector.Info model,long bytes,long storageBytes,String sha256,boolean archived,boolean thumbnail,Processing processing) {
 public Stored(Template t,GlbInspector.Info m,long b,long storage,String sha,boolean a,boolean thumb){this(t,m,b,storage,sha,a,thumb,null);}}

 public record Write(Template template,long version) {}
 public record View(UUID id,Template template,GlbInspector.Info model,long bytes,String sha256,boolean bundled,String provider,String collection,String sourceUrl,String license,String modelUrl,String thumbnailUrl,long version,Processing processing) { public View(UUID id,Template t,GlbInspector.Info m,long b,String sha,boolean bundled,String provider,String collection,String sourceUrl,String license,String modelUrl,String thumbnailUrl,long version){this(id,t,m,b,sha,bundled,provider,collection,sourceUrl,license,modelUrl,thumbnailUrl,version,null);}}
 public static final Set<String> CATEGORIES=Set.of("Beds","Sofas","Chairs","Desks","Tables","Storage","Shelves","Nightstands","Plants","Decor","Other");
 public static List<String> validate(Reference ref,Size proxy){var e=new ArrayList<String>();if(ref==null)return e;if(ref.assetId()==null)e.add("Furniture requires a source asset UUID");Size d=ref.dimensions();if(d==null||d.width()<1||d.height()<1||d.depth()<1)e.add("Furniture visual dimensions must be positive whole millimeters within the signed 32-bit coordinate representation");else if(proxy!=null&&(d.width()>proxy.width()||d.height()>proxy.height()||d.depth()>proxy.depth()))e.add("Furniture collision envelope must contain the configured visual dimensions");return e;}
 public static List<String> validate(Template t){if(t==null)return List.of("Furniture template required");var e=new ArrayList<String>();if(t.name()==null||t.name().isBlank()||t.name().length()>120||t.description()==null||t.description().length()>2000||t.category()==null||!CATEGORIES.contains(t.category()))e.add("Furniture needs a name, valid category and description up to 2000 characters");e.addAll(ShapeGeometry.validate(t.proxy()));if(e.isEmpty())e.addAll(validate(new Reference(new UUID(0,1),t.dimensions()),ShapeGeometry.bounds(t.proxy())));if(t.weightGrams()<1||t.weightGrams()>1000000000L)e.add("Planning weight must be 1-1,000,000,000 whole grams");return e;}
}
