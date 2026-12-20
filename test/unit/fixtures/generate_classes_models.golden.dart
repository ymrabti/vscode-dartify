import 'package:flutter/foundation.dart' show listEquals;

const Object _dartifyUnset = Object();

/*
{
    "name": "Ada",
    "_nickname": "A",
    "age": 22,
    "tags": [
        "a",
        "b"
    ],
    "profile": {
        "city": "Rabat"
    }
}
*/
    

class User {
    final String name;
    final String? nickname;
    final int age;
    final List<UserTagsEnum> tags;
    final Profile profile;

     User({
    
        		required this.name,
		 this.nickname,
		required this.age,
		required this.tags,
		required this.profile,
    });

    User copyWith({
        		String? name, 
		Object? nickname = _dartifyUnset, 
		int? age, 
		List<UserTagsEnum>? tags, 
		Profile? profile, }){
        return User(
        
        name: name ?? this.name,
nickname: identical(nickname, _dartifyUnset) ? this.nickname : nickname as String?,
age: age ?? this.age,
tags: tags ?? this.tags,
profile: profile ?? this.profile,
        );
    }
    
    
    Map<String,Object?> toJson(){
        return <String, Object?>{
            'name': name,
if (nickname != null) '_nickname': nickname,
'age': age,
'tags': tags.map<String>((e) => e.wireName).toList(),
'profile': profile.toJson(),
        };
    }

    
    

    factory User.fromJson(Map<String , Object?> json){
        return User(
    
            name: json['name'] as String,
nickname: json['_nickname'] as String?,
age: int.parse('${json['age']}'),
tags: (json['tags'] as List<dynamic>).map<UserTagsEnum>((dynamic data) => UserTagsEnum.fromWire(data as String)).toList(),
profile: Profile.fromJson(json['profile'] as Map<String, Object?>),
        );
    }

   

   

    @override
    String toString(){
        return toJson().toString();
    }


    @override
    bool operator ==(Object other){
        return other is User && 
            other.runtimeType == runtimeType &&//
            other.name == name &&// 
other.nickname == nickname &&// 
other.age == age &&// 
listEquals(other.tags, tags) &&// 
other.profile == profile;
    }
      
    @override
    int get hashCode {
        // Hash every field; Object.hash is capped at 20 arguments.
        return Object.hashAll([
            runtimeType,
            name, 
            nickname, 
            age, 
            tags, 
            profile,
        ]);
    }



}



      


class Profile {
    final String city;

     Profile({
    
        		required this.city,
    });

    Profile copyWith({
        		String? city, }){
        return Profile(
        
        city: city ?? this.city,
        );
    }
    
    
    Map<String,Object?> toJson(){
        return <String, Object?>{
            'city': city,
        };
    }

    
    

    factory Profile.fromJson(Map<String , Object?> json){
        return Profile(
    
            city: json['city'] as String,
        );
    }

   

   

    @override
    String toString(){
        return toJson().toString();
    }


    @override
    bool operator ==(Object other){
        return other is Profile && 
            other.runtimeType == runtimeType &&//
            other.city == city;
    }
      
    @override
    int get hashCode {
        // Hash every field; Object.hash is capped at 20 arguments.
        return Object.hashAll([
            runtimeType,
            city,
        ]);
    }



}



      
  
     