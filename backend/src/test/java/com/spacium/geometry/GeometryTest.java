package com.spacium.geometry;
import com.spacium.geometry.Geometry.*;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;
class GeometryTest {
    Space space=new Space(new Size(1000,1000,1000),1000);
    Box box(int x,int y,int z,Orientation o) {return new Box(UUID.randomUUID(),"Box","SKU",new Size(200,300,400),500,Set.of(Orientation.XYZ),true,false,o,new Position(x,y,z));}
    @Test void rejectsOutsideBounds(){assertThat(Geometry.validate(space,List.of(box(801,0,0,Orientation.XYZ)))).anyMatch(e->e.contains("outside"));}
    @Test void rejectsOverlaps(){assertThat(Geometry.validate(space,List.of(box(0,0,0,Orientation.XYZ),box(199,0,0,Orientation.XYZ)))).anyMatch(e->e.contains("overlaps"));}
    @Test void allowsTouchingFaces(){assertThat(Geometry.validate(space,List.of(box(0,0,0,Orientation.XYZ),box(200,0,0,Orientation.XYZ)))).isEmpty();}
    @Test void rejectsOverweight(){assertThat(Geometry.validate(new Space(space.size(),499),List.of(box(0,0,0,Orientation.XYZ)))).contains("Total weight exceeds capacity");}
    @Test void rejectsDisallowedOrientation(){assertThat(Geometry.validate(space,List.of(box(0,0,0,Orientation.ZYX)))).anyMatch(e->e.contains("orientation"));}
    @Test void permutesAllSixAxes(){var s=new Size(2,3,4);assertThat(Arrays.stream(Orientation.values()).map(s::oriented).distinct()).hasSize(6);assertThat(s.oriented(Orientation.ZXY)).isEqualTo(new Size(4,2,3));}
}
