package com.project.casino.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
import com.project.casino.dto.AvatarSkinDto;

public interface AvatarSkinMapper {
    @Select("SELECT user_id FROM users WHERE user_id = #{userId} FOR UPDATE")
    Long lockUser(@Param("userId") Long userId);

    @Select("SELECT i.item_id, i.item_code, i.item_name, i.price_chips, i.required_vip_level, i.asset_url, "
          + "v.inventory_id, COALESCE(v.is_equipped, 0) AS equipped "
          + "FROM items i LEFT JOIN user_inventory v ON v.item_id = i.item_id AND v.user_id = #{userId} "
          + "WHERE i.slot_type = 'CHARACTER_SKIN' AND i.is_active = 1 ORDER BY i.price_chips, i.item_id")
    List<AvatarSkinDto> catalog(@Param("userId") Long userId);

    @Insert("INSERT INTO user_inventory (user_id, item_id, is_equipped) VALUES (#{userId}, #{itemId}, 0)")
    int addOwned(@Param("userId") Long userId, @Param("itemId") Long itemId);

    @Update("UPDATE user_inventory v JOIN items i ON i.item_id = v.item_id "
          + "SET v.is_equipped = 0 WHERE v.user_id = #{userId} AND i.slot_type = 'CHARACTER_SKIN' AND v.is_equipped = 1")
    int clearEquipped(@Param("userId") Long userId);

    @Update("UPDATE user_inventory v JOIN items i ON i.item_id = v.item_id SET v.is_equipped = 1 "
          + "WHERE v.user_id = #{userId} AND v.item_id = #{itemId} AND i.slot_type = 'CHARACTER_SKIN' AND i.is_active = 1")
    int equip(@Param("userId") Long userId, @Param("itemId") Long itemId);
}