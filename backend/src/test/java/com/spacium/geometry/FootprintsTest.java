package com.spacium.geometry;

import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry.*;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.assertj.core.api.Assertions.*;

public class FootprintsTest {
    public static final List<Vertex> L=List.of(new Vertex(0,0),new Vertex(600,0),new Vertex(600,200),new Vertex(200,200),new Vertex(200,600),new Vertex(0,600));
    public static Box object(int id,Definition g,int x,int y,int z,boolean locked){
        return new Box(new UUID(2,id),"Cargo "+id,"SKU-"+id,ShapeGeometry.bounds(g),100,
            Set.of(Orientation.XYZ,Orientation.ZYX),g instanceof BoxShape,false,Orientation.XYZ,new Position(x,y,z),locked,false,
            "REF-"+id,"Notes "+id,g,new Appearance("#238a91",Finish.GLOSS));
    }
    Box box(int x,int y,int z){return object(2,new BoxShape(150,100,150),x,y,z,false);}
    @Test void boxBoxPreservesStrictInteriorBehavior(){var a=box(0,0,0);assertThat(Geometry.overlaps(a,box(149,0,0))).isTrue();assertThat(Geometry.overlaps(a,box(150,0,0))).isFalse();}
    @Test void boxCylinderUsesCurvedFootprint(){var c=object(1,new Cylinder(100,100,8),0,0,0,false);assertThat(Geometry.overlaps(c,object(2,new BoxShape(20,100,20),0,0,0,false))).isFalse();assertThat(Geometry.overlaps(c,box(90,0,90))).isTrue();}
    @Test void cylindersAllowDiagonalEnvelopeOverlap(){var a=object(1,new Cylinder(100,100,8),0,0,0,false);assertThat(Geometry.overlaps(a,object(2,new Cylinder(100,100,128),150,0,150,false))).isFalse();assertThat(Geometry.overlaps(a,object(2,new Cylinder(100,100,128),140,0,140,false))).isTrue();}
    @Test void prismUsesItsTriangle(){var a=object(1,new Prism(List.of(new Vertex(0,0),new Vertex(600,0),new Vertex(0,600)),100,true),0,0,0,false);assertThat(Geometry.overlaps(a,box(400,0,400))).isFalse();assertThat(Geometry.overlaps(a,box(100,0,100))).isTrue();}
    @Test void recessAccepts150BoxAndRejectsArmPenetration(){var a=object(1,new ExtrudedPolygon(L,100,true),0,0,0,false);assertThat(Geometry.overlaps(a,box(200,0,200))).isFalse();assertThat(Geometry.overlaps(a,box(199,0,200))).isTrue();assertThat(Geometry.overlaps(a,box(0,0,0))).isTrue();}
    @Test void faceEdgeAndVerticalContactAreValid(){var a=object(1,new ExtrudedPolygon(L,100,true),0,0,0,false);assertThat(Geometry.overlaps(a,box(200,0,200))).isFalse();assertThat(Geometry.overlaps(a,box(0,100,0))).isFalse();assertThat(Geometry.overlaps(a,box(0,99,0))).isTrue();}
    @Test void yawIsProperRotationAndBothWindingsWork(){var a=object(1,new ExtrudedPolygon(L,100,true),0,0,0,false).at(new Position(0,0,0),Orientation.ZYX);assertThat(Geometry.overlaps(a,box(200,0,0))).isFalse();assertThat(Geometry.overlaps(a,box(200,0,500))).isTrue();var reverse=new ArrayList<>(L);Collections.reverse(reverse);assertThat(Footprints.polygon(object(1,new ExtrudedPolygon(reverse,100,true),0,0,0,false)).getArea()).isEqualTo(200000);}
    @Test void invalidTopologyFailsClosed(){var bad=object(1,new ExtrudedPolygon(List.of(new Vertex(0,0),new Vertex(10,10),new Vertex(0,10),new Vertex(10,0)),100,true),0,0,0,false);assertThatThrownBy(()->Footprints.polygon(bad)).isInstanceOf(IllegalArgumentException.class);}
    @Test void cylinderApproximationIsIndependentOfRendererAndConservative(){var a=object(1,new Cylinder(500000,100,8),0,0,0,false);var b=object(2,new Cylinder(500000,100,128),0,0,0,false);assertThat(Footprints.polygon(a).equalsExact(Footprints.polygon(b))).isTrue();assertThat(Footprints.polygon(a).getArea()).isGreaterThan(Math.PI*500000*500000);assertThat(Footprints.polygon(a).getEnvelopeInternal().getMaxX()).isCloseTo(1000000,within(1e-8));}
    @Test void largeCoordinatesAndOneMillimeterPenetration(){var a=object(1,new ExtrudedPolygon(L,100,true),999000,0,999000,false);assertThat(Geometry.overlaps(a,box(999199,0,999200))).isTrue();assertThat(Geometry.overlaps(a,box(999200,0,999200))).isFalse();}
}
